const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TURNSTILE_ACTION = "public_submission";

export async function requireTurnstile(req, res, next) {
  const secret = String(process.env.TURNSTILE_SECRET_KEY || process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || "").trim();

  if (process.env.NODE_ENV !== "production" && !secret) return next();
  if (!secret) {
    return res.status(503).json({ message: "Submission security is not configured. Please contact the site owner." });
  }

  const token = String(req.body?.turnstileToken || req.get("cf-turnstile-response") || "").trim();
  if (!token) return res.status(403).json({ message: "Please complete the security check and try again." });

  const form = new URLSearchParams({ secret, response: token });
  const remoteIp = String(req.ip || "").trim();
  if (remoteIp) form.set("remoteip", remoteIp);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
      signal: controller.signal,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.success !== true || result?.action !== TURNSTILE_ACTION) {
      return res.status(403).json({ message: "Security verification failed or expired. Please try again." });
    }

    const hostname = String(result.hostname || "").toLowerCase();
    const allowedHostnames = String(process.env.TURNSTILE_ALLOWED_HOSTNAMES || "aheadterra.com,www.aheadterra.com")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);
    if (hostname && allowedHostnames.length && !allowedHostnames.includes(hostname)) {
      return res.status(403).json({ message: "Security verification failed. Please try again." });
    }

    return next();
  } catch (_error) {
    return res.status(503).json({ message: "Security verification is temporarily unavailable. Please try again." });
  } finally {
    clearTimeout(timeout);
  }
}