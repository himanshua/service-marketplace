const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
const TURNSTILE_ACTION = "public_submission";

let scriptPromise;
let nativeFetch = typeof window !== "undefined" ? window.fetch.bind(window) : fetch;
let fetchInterceptorInstalled = false;

function loadTurnstile() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(new Error("Security check is only available in a browser."));
  }
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    let script = document.querySelector('script[data-turnstile-script="1"]');
    if (!script) {
      script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.turnstileScript = "1";
      document.head.appendChild(script);
    }

    script.addEventListener("load", () => {
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error("Security check could not be loaded. Please try again."));
    }, { once: true });
    script.addEventListener("error", () => reject(new Error("Security check could not be loaded. Please try again.")), { once: true });
  }).catch((error) => {
    scriptPromise = null;
    throw error;
  });

  return scriptPromise;
}

export async function getPublicSubmissionTurnstileToken() {
  if (!TURNSTILE_SITE_KEY) {
    throw new Error("Security verification is not configured. Please contact the site owner.");
  }

  const turnstile = await loadTurnstile();
  if (typeof turnstile.render !== "function" || typeof turnstile.execute !== "function") {
    throw new Error("Security check is unavailable. Please refresh and try again.");
  }

  const container = document.createElement("div");
  container.setAttribute("aria-hidden", "true");
  document.body.appendChild(container);
  let widgetId;

  try {
    return await new Promise((resolve, reject) => {
      let settled = false;
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        callback(value);
      };
      const timeout = setTimeout(() => finish(reject, new Error("Security check timed out. Please try again.")), 15000);

      try {
        widgetId = turnstile.render(container, {
          sitekey: TURNSTILE_SITE_KEY,
          action: TURNSTILE_ACTION,
          size: "invisible",
          appearance: "interaction-only",
          callback: (token) => token
            ? finish(resolve, token)
            : finish(reject, new Error("Security check failed. Please try again.")),
          "error-callback": () => finish(reject, new Error("Security check failed. Please try again.")),
          "expired-callback": () => finish(reject, new Error("Security check expired. Please try again.")),
          "timeout-callback": () => finish(reject, new Error("Security check timed out. Please try again.")),
        });
        turnstile.execute(widgetId);
      } catch (_error) {
        finish(reject, new Error("Security check failed. Please refresh and try again."));
      }
    });
  } finally {
    if (widgetId != null && typeof turnstile.remove === "function") {
      try { turnstile.remove(widgetId); } catch (_error) { /* best effort cleanup */ }
    }
    container.remove();
  }
}

const TURNSTILE_PROTECTED_PATHS = [
  /^\/api\/(?:enquiries|enquiry)\/?$/,
  /^\/api\/feedback\/request\/?$/,
  /^\/api\/paypal-consultation\/?$/,
  /^\/api\/(?:print-orders|cctv-installation)\/?$/,
  /^\/api\/auth\/(?:signup|google-login)\/?$/,
  /^\/api\/tarot\/session\/?$/,
  /^\/api\/d1-moon-comment(?:\/[^/]+\/replies)?\/?$/,
];

export async function publicSubmissionFetch(url, options = {}) {
  const isRequest = typeof Request !== "undefined" && url instanceof Request;
  const requestUrl = isRequest ? url.url : url;
  const method = String(options.method || (isRequest ? url.method : "GET")).toUpperCase();
  let parsedUrl;
  try {
    parsedUrl = new URL(requestUrl, typeof window === "undefined" ? "https://aheadterra.com" : window.location.origin);
  } catch {
    // Always use the saved native fetch here; calling global fetch would recurse
    // because this function is installed as the window.fetch interceptor.
    return nativeFetch(url, options);
  }

  if (method !== "POST" || !TURNSTILE_PROTECTED_PATHS.some((pattern) => pattern.test(parsedUrl.pathname))) {
    return nativeFetch(url, options);
  }

  let payload;
  try {
    payload = typeof options.body === "string" ? JSON.parse(options.body) : { ...(options.body || {}) };
  } catch {
    throw new Error("Unable to prepare the security check for this submission.");
  }

  const turnstileToken = await getPublicSubmissionTurnstileToken();
  return nativeFetch(url, {
    ...options,
    body: JSON.stringify({ ...payload, turnstileToken }),
  });
}

export function installPublicSubmissionFetchProtection() {
  if (typeof window === "undefined" || fetchInterceptorInstalled) return;
  nativeFetch = window.fetch.bind(window);
  fetchInterceptorInstalled = true;
  window.fetch = (input, init) => publicSubmissionFetch(input, init);
}

if (typeof window !== "undefined") installPublicSubmissionFetchProtection();