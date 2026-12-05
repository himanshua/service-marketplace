"use client";
import { useEffect } from "react";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
let turnstileScriptPromise = null;
let turnstileTokenPromise = null;
const DEVICE_ID_KEY = "visitor_device_id";
const DEVICE_ID_COOKIE = "visitor_device_id";

function getTurnstileState() {
  if (typeof window === "undefined") {
    return {
      scriptPromise: null,
      tokenPromise: null,
      widgetId: null,
      container: null,
      executing: false,
      needsReset: false,
    };
  }
  if (!window.__aheadterraTurnstileState) {
    window.__aheadterraTurnstileState = {
      scriptPromise: null,
      tokenPromise: null,
      widgetId: null,
      container: null,
      executing: false,
      needsReset: false,
    };
  }
  return window.__aheadterraTurnstileState;
}

function readCookie(name) {
  try {
    if (typeof document === "undefined") return "";
    const cookies = String(document.cookie || "").split(";");
    for (const c of cookies) {
      const [k, ...rest] = c.split("=");
      if (String(k || "").trim() === name) {
        return decodeURIComponent(rest.join("=") || "");
      }
    }
    return "";
  } catch {
    return "";
  }
}

function writeCookie(name, value, maxAgeSeconds) {
  try {
    if (typeof document === "undefined") return;
    document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
  } catch {
    // ignore
  }
}

function getOrCreateStableDeviceId() {
  let deviceId = "";

  try {
    if (typeof localStorage !== "undefined") {
      deviceId = localStorage.getItem(DEVICE_ID_KEY) || "";
    }
  } catch {
    // ignore
  }

  if (!deviceId) deviceId = readCookie(DEVICE_ID_COOKIE);

  if (!deviceId) {
    try {
      if (typeof sessionStorage !== "undefined") {
        deviceId = sessionStorage.getItem(DEVICE_ID_KEY) || "";
      }
    } catch {
      // ignore
    }
  }

  if (!deviceId) {
    try {
      deviceId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    } catch (_cryptoError) {
      deviceId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
  }

  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
  } catch {
    // ignore
  }

  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
  } catch {
    // ignore
  }

  // Keep one-year cookie fallback for restrictive storage environments.
  writeCookie(DEVICE_ID_COOKIE, deviceId, 365 * 24 * 60 * 60);
  return deviceId;
}

function ensureTurnstileScript() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.turnstile) return Promise.resolve(window.turnstile);
  const state = getTurnstileState();
  if (state.scriptPromise) return state.scriptPromise;
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-turnstile-script="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(window.turnstile || null), { once: true });
      existing.addEventListener("error", () => resolve(null), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.setAttribute("data-turnstile-script", "1");
    script.onload = () => resolve(window.turnstile || null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  state.scriptPromise = turnstileScriptPromise;

  return turnstileScriptPromise;
}

async function getTurnstileToken() {
  // Visitor logging is passive. Do not execute Turnstile here; public
  // submission forms use a dedicated guarded challenge, preventing duplicate
  // widget execution during navigation or React StrictMode checks.
  return null;
}

export default function ClientVisitLogger() {
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    let alreadyLogged = false;
    let alreadyLoggedGeo = false;
    try {
      alreadyLogged = !!sessionStorage.getItem("aheadterra_visit_logged");
      alreadyLoggedGeo = !!sessionStorage.getItem("aheadterra_visit_logged_geo");
    } catch (e) {
      alreadyLogged = false;
      alreadyLoggedGeo = false;
    }
    (async () => {
      try {
        const getGeoBestEffort = async () => {
          try {
            if (typeof navigator === "undefined" || !navigator.geolocation) return null;

            // Avoid location popups on load (especially across subdomains).
            // For passive visit logging, capture GPS only when already granted.
            if (!navigator.permissions?.query) return null;

            let permissionState = "unknown";
            try {
              const status = await navigator.permissions.query({ name: "geolocation" });
              if (status && status.state) permissionState = status.state;
            } catch (e) {
              return null;
            }
            if (permissionState !== "granted") return null;

            const overallTimeoutMs = 7000;
            const geoTimeoutMs = 6000;
            const maximumAgeMs = 30000;

            const pos = await new Promise((resolve) => {
              let done = false;
              const t = setTimeout(() => {
                if (done) return;
                done = true;
                resolve(null);
              }, overallTimeoutMs);
              try {
                navigator.geolocation.getCurrentPosition(
                  (p) => {
                    if (done) return;
                    done = true;
                    clearTimeout(t);
                    resolve(p);
                  },
                  () => {
                    if (done) return;
                    done = true;
                    clearTimeout(t);
                    resolve(null);
                  },
                  { enableHighAccuracy: true, timeout: geoTimeoutMs, maximumAge: maximumAgeMs }
                );
              } catch (e) {
                if (done) return;
                done = true;
                clearTimeout(t);
                resolve(null);
              }
            });

            if (!pos || !pos.coords) return null;
            const lat = typeof pos.coords.latitude === "number" ? pos.coords.latitude : Number(pos.coords.latitude);
            const lon = typeof pos.coords.longitude === "number" ? pos.coords.longitude : Number(pos.coords.longitude);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
            return {
              latitude: lat,
              longitude: lon,
              accuracy: typeof pos.coords.accuracy === "number" ? pos.coords.accuracy : null,
            };
          } catch (e) {
            return null;
          }
        };

        const deviceId = getOrCreateStableDeviceId();

        let ua = "";
        let platform = "";
        let languages = [];
        let screenSize = "";
        let hwConcurrency = null;
        let deviceMemory = null;
        let touchPoints = 0;
        try {
          ua = typeof navigator !== "undefined" ? (navigator.userAgent || "") : "";
          platform = typeof navigator !== "undefined" ? (navigator.platform || "") : "";
          languages = typeof navigator !== "undefined"
            ? (navigator.languages || (navigator.language ? [navigator.language] : []))
            : [];
          screenSize = typeof screen !== "undefined" ? `${screen.width}x${screen.height}` : "";
          hwConcurrency = typeof navigator !== "undefined" ? (navigator.hardwareConcurrency || null) : null;
          deviceMemory = typeof navigator !== "undefined" ? (navigator.deviceMemory || null) : null;
          touchPoints = typeof navigator !== "undefined" ? (navigator.maxTouchPoints || 0) : 0;
        } catch (_browserInfoError) {
          ua = "";
          platform = "";
          languages = [];
          screenSize = "";
        }

        let uaData = null;
        try {
          if (typeof navigator !== "undefined" && navigator.userAgentData) {
            const high = await navigator.userAgentData.getHighEntropyValues?.(['platform','model','platformVersion','uaFullVersion']) || {};
            uaData = { brands: navigator.userAgentData.brands || navigator.userAgentData.uaList || [], mobile: navigator.userAgentData.mobile, ...high };
          }
        } catch (_uaDataError) {
          try {
            uaData = typeof navigator !== "undefined"
              ? { brands: navigator.userAgentData?.brands, mobile: navigator.userAgentData?.mobile }
              : null;
          } catch (_fallbackError) {
            uaData = null;
          }
        }

        let timezone = "UTC";
        try {
          timezone = typeof Intl !== "undefined" && Intl.DateTimeFormat
            ? (Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC")
            : "UTC";
        } catch (_timezoneError) {
          timezone = "UTC";
        }

        // For first-time logging, try to include GPS if available.
        // If we've already logged in this tab, we still allow a one-time follow-up
        // POST with GPS to improve locality (neighborhood-level).
        const shouldTryGeo = !alreadyLoggedGeo;
        const geo = shouldTryGeo ? await getGeoBestEffort() : null;

        const payload = {
          deviceId,
          ua,
          uaData,
          platform,
          languages,
          timezone,
          screenSize,
          hwConcurrency,
          deviceMemory,
          touchPoints,
          turnstileToken: await getTurnstileToken(),
          ...(geo
            ? {
                latitude: geo.latitude,
                longitude: geo.longitude,
                meta: {
                  geoAccuracy: geo.accuracy,
                  geoSource: 'browser',
                  webdriver: typeof navigator !== 'undefined' ? navigator.webdriver === true : false,
                },
              }
            : {}),
        };

        // If there is no geo, still pass webdriver as a bot signal.
        if (!payload.meta) {
          payload.meta = { webdriver: typeof navigator !== 'undefined' ? navigator.webdriver === true : false };
        }

        // If we already logged and we didn't get geo, don't post again.
        if (!alreadyLogged || geo) {
          try {
            if (typeof window === "undefined" || typeof fetch !== "function") return;
            const response = await fetch('/api/visitors', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
            if (response.ok) {
              const responseJson = await response.json().catch(() => null);
              if (responseJson?.ok) {
                try {
                  if (typeof sessionStorage !== "undefined") {
                    sessionStorage.setItem("aheadterra_visit_logged", "1");
                    if (geo) sessionStorage.setItem("aheadterra_visit_logged_geo", "1");
                  }
                } catch (_sessionError) {
                  // Restricted storage is optional; visitor logging can continue.
                }
              }
            }
          } catch (e) {
            // ignore
          }
        }
      } catch (e) {
        // ignore
      }
    })();
  }, []);
  return null;
}
