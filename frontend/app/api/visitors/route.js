import { NextResponse } from "next/server";
import { getVisitorsCollection, getVisitorSecurityEventsCollection } from "../../../lib/mongo";
import UAParser from "ua-parser-js";

export const dynamic = "force-dynamic";

const GOOGLE_GEOCODING_API_KEY =
  process.env.GOOGLE_GEOCODING_API_KEY || process.env.GOOGLE_MAPS_API_KEY || null;
const TURNSTILE_SECRET_KEY =
  process.env.TURNSTILE_SECRET_KEY || process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || "";
const TURNSTILE_ENFORCEMENT_MODE = String(process.env.VISITOR_TURNSTILE_ENFORCEMENT || "soft").toLowerCase();

const VISITOR_POST_WINDOW_MS = 60 * 1000;
const VISITOR_POST_LIMIT_PER_IP = 90;
const visitorPostRateMap = new Map();
const VISITOR_DEVICE_COOLDOWN_MS = Number(process.env.VISITOR_DEVICE_COOLDOWN_MS || 30 * 60 * 1000);

function normalizeDeviceId(value) {
  const s = asTrimmedString(value);
  if (!s) return "";
  return s.replace(/^['"]+|['"]+$/g, "").trim().toLowerCase();
}

function getExcludedDeviceIdsSet() {
  return new Set(
    String(process.env.VISITOR_EXCLUDED_DEVICE_IDS || "")
      .split(",")
      .map((v) => normalizeDeviceId(v))
      .filter(Boolean)
  );
}

function getExcludedUserAgentTerms() {
  return String(process.env.VISITOR_EXCLUDED_USER_AGENTS || "")
    .split(",")
    .map((v) => asTrimmedString(v).replace(/^['"]+|['"]+$/g, "").toLowerCase())
    .filter(Boolean);
}

function getClientIpFromRequest(request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return asTrimmedString(forwarded || realIp || "");
}

function checkAndRecordVisitorRate(ip) {
  const ipStr = asTrimmedString(ip);
  if (!ipStr) return true;

  const now = Date.now();
  const entry = visitorPostRateMap.get(ipStr);
  if (!entry || now > entry.resetAt) {
    visitorPostRateMap.set(ipStr, { count: 1, resetAt: now + VISITOR_POST_WINDOW_MS });
    return true;
  }

  if (entry.count >= VISITOR_POST_LIMIT_PER_IP) {
    return false;
  }

  entry.count += 1;
  visitorPostRateMap.set(ipStr, entry);
  return true;
}

function buildDeviceFingerprint(payload) {
  try {
    const ip = asTrimmedString(payload?.ip).toLowerCase();
    const ua = asTrimmedString(payload?.userAgent).toLowerCase();
    const platform = asTrimmedString(payload?.platform).toLowerCase();
    const timezone = asTrimmedString(payload?.timezone).toLowerCase();
    const language = Array.isArray(payload?.languages)
      ? asTrimmedString(payload.languages[0]).toLowerCase()
      : "";

    if (!ip || !ua) return "";
    return `${ip}|${ua}|${platform}|${timezone}|${language}`;
  } catch {
    return "";
  }
}

function isLikelyHumanBrowserUA(userAgent) {
  const ua = asTrimmedString(userAgent).toLowerCase();
  if (!ua) return false;

  // Positive browser signals.
  const browserSignal = /(mozilla|chrome|safari|firefox|edg|opr)/i.test(ua);
  if (!browserSignal) return false;

  // Obvious non-human/automation markers.
  const blockedSignal = /(headlesschrome|puppeteer|playwright|selenium|cypress|phantomjs|curl|wget|python-requests|aiohttp|bot|crawler|spider)/i.test(ua);
  if (blockedSignal) return false;

  return true;
}

async function verifyTurnstileToken(token, remoteIp) {
  if (!TURNSTILE_SECRET_KEY) {
    return {
      ok: process.env.NODE_ENV !== "production",
      reason: "turnstile_not_configured",
      errorCodes: [],
    };
  }

  const tokenStr = asTrimmedString(token);
  if (!tokenStr) {
    return { ok: false, reason: "missing_turnstile_token", errorCodes: [] };
  }

  const body = new URLSearchParams();
  body.set("secret", TURNSTILE_SECRET_KEY);
  body.set("response", tokenStr);
  const ipStr = asTrimmedString(remoteIp);
  if (ipStr) body.set("remoteip", ipStr);

  const data = await fetchJsonWithTimeout(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    3500,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    }
  );

  if (!data || data.success !== true) {
    return {
      ok: false,
      reason: "turnstile_failed",
      errorCodes: Array.isArray(data?.["error-codes"]) ? data["error-codes"] : [],
      action: asTrimmedString(data?.action) || null,
      hostname: asTrimmedString(data?.hostname) || null,
    };
  }

  if (data.action && data.action !== "visit_logger") {
    return {
      ok: false,
      reason: "turnstile_action_mismatch",
      errorCodes: Array.isArray(data?.["error-codes"]) ? data["error-codes"] : [],
      action: asTrimmedString(data.action),
      hostname: asTrimmedString(data?.hostname) || null,
    };
  }

  return {
    ok: true,
    reason: "ok",
    errorCodes: Array.isArray(data?.["error-codes"]) ? data["error-codes"] : [],
    action: asTrimmedString(data?.action) || "visit_logger",
    hostname: asTrimmedString(data?.hostname) || null,
  };
}

async function logVisitorSecurityEvent({ type, request, body, reason, status, details = null }) {
  try {
    const secCol = await getVisitorSecurityEventsCollection();
    const ip = getClientIpFromRequest(request) || null;
    const ua = request.headers.get("user-agent") || null;
    const event = {
      type: asTrimmedString(type) || "visitor_security_event",
      reason: asTrimmedString(reason) || "unknown",
      status: Number(status) || 200,
      ip,
      userAgent: ua,
      deviceId: body?.deviceId || null,
      source: "api_visitors_post",
      details: details && typeof details === "object" ? details : null,
      createdAt: new Date(),
    };
    await secCol.insertOne(event);
  } catch {
    // Best-effort metric logging only.
  }
}

async function logBlockedVisitorAttempt({ request, body, reason, status }) {
  await logVisitorSecurityEvent({
    type: "visitor_blocked",
    request,
    body,
    reason,
    status,
  });
}

function hasMongoEnv() {
  const uri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    process.env.MONGODB_URL ||
    process.env.DATABASE_URL;

  const dbName =
    process.env.MONGODB_DB ||
    process.env.MONGO_DB ||
    process.env.MONGODB_DATABASE ||
    process.env.DB_NAME;

  return Boolean(uri && dbName);
}

function asTrimmedString(value) {
  if (value == null) return "";
  try {
    return String(value).trim();
  } catch {
    return "";
  }
}

function escapeRegex(value) {
  return asTrimmedString(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseDateParam(value) {
  const s = asTrimmedString(value);
  if (!s) return null;
  const d = new Date(s);
  if (!Number.isFinite(d.getTime())) return null;
  return d;
}

function maskIp(ip) {
  const s = asTrimmedString(ip);
  if (!s) return "";
  if (s.includes(".")) {
    const parts = s.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.x`;
  }
  if (s.includes(":")) {
    const parts = s.split(":").filter(Boolean);
    if (parts.length >= 2) return `${parts[0]}:${parts[1]}::`;
  }
  return s;
}

function addAndClause(filter, clause) {
  if (!filter || !clause || typeof clause !== "object") return;
  if (!Array.isArray(filter.$and)) filter.$and = [];
  filter.$and.push(clause);
}

function buildVisitorDetail(doc) {
  const parsedFromDoc = doc?.parsed && typeof doc.parsed === "object" ? doc.parsed : null;
  const ua = asTrimmedString(doc?.userAgent || doc?.ua);
  const parsed = parsedFromDoc || (ua ? new UAParser(ua).getResult() : null);

  const deviceLabel =
    (doc?.deviceBrand && doc?.deviceModel && `${asTrimmedString(doc.deviceBrand)} ${asTrimmedString(doc.deviceModel)}`.trim()) ||
    asTrimmedString(doc?.deviceModel) ||
    asTrimmedString(doc?.deviceBrand) ||
    asTrimmedString(doc?.deviceLabel) ||
    extractDeviceLabel(doc) ||
    "Other";

  const identity = asTrimmedString(doc?.deviceId) || asTrimmedString(doc?.deviceFingerprint);

  return {
    _id: doc?._id,
    createdAt: doc?.createdAt || null,
    isBot: Boolean(doc?.isBot),
    botReason: asTrimmedString(doc?.botReason) || null,
    location: {
      locality: doc?.locality || null,
      city: doc?.city || null,
      region: doc?.region || null,
      country: doc?.country || null,
      countryCode: doc?.countryCode || null,
      postal: doc?.postal || null,
      formattedAddress: doc?.formattedAddress || null,
      latitude: doc?.latitude ?? null,
      longitude: doc?.longitude ?? null,
    },
    network: {
      ipMasked: maskIp(doc?.ip),
      timezone: doc?.timezone || null,
      languages: Array.isArray(doc?.languages) ? doc.languages : [],
    },
    device: {
      label: deviceLabel,
      brand: doc?.deviceBrand || parsed?.device?.vendor || null,
      model: doc?.deviceModel || parsed?.device?.model || doc?.uaData?.model || null,
      category: doc?.deviceCategory || parsed?.device?.type || null,
      platform: doc?.platform || parsed?.os?.name || null,
      screenSize: doc?.screenSize || null,
      touchPoints: doc?.touchPoints ?? null,
      memoryGb: doc?.deviceMemory ?? null,
      hwConcurrency: doc?.hwConcurrency ?? null,
      identity: identity || null,
    },
    browser: {
      name: parsed?.browser?.name || null,
      version: parsed?.browser?.version || null,
      engine: parsed?.engine?.name || null,
      engineVersion: parsed?.engine?.version || null,
      userAgent: ua || null,
    },
  };
}

function normalizeCityRegionCountry(value) {
  const s = asTrimmedString(value).toLowerCase();
  if (!s) return "";
  return s.replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

function normalizePostal(value) {
  let s = asTrimmedString(value).toLowerCase();
  if (!s) return "";
  if (s.includes(",")) s = s.split(",")[0];
  return s.replace(/[^a-z0-9]/g, "");
}

function toFiniteNumber(value) {
  if (value == null) return NaN;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

function isShortCodeLike(value) {
  const s = asTrimmedString(value);
  if (!s) return false;
  // Common for region/state abbreviations (CA, NY, UP, etc.)
  return /^[A-Za-z]{2,3}$/.test(s);
}

function isClearlyBadPlaceValue(value) {
  const s = normalizeCityRegionCountry(value);
  if (!s) return true;
  // Avoid treating generic placeholders as "real" places.
  if (s === "unknown" || s === "na" || s === "n a" || s === "none" || s === "null") return true;
  return false;
}

async function fetchJsonWithTimeout(url, timeoutMs, init) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, cache: "no-store", signal: controller.signal });
    if (!res || !res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function tryEnrichFromIP(ip) {
  const ipStr = asTrimmedString(ip);
  if (!ipStr) return {};

  const data = await fetchJsonWithTimeout(
    `https://ipapi.co/${encodeURIComponent(ipStr)}/json/`,
    2500,
    { headers: { "User-Agent": "ServiceMarketplace/1.0" } }
  );
  if (!data) return {};

  return {
    city: data.city || null,
    region: data.region || data.region_code || null,
    country: data.country_name || data.country || null,
    countryCode: data.country || data.country_code || null,
    postal: data.postal || data.postal_code || null,
    latitude: data.latitude != null || data.lat != null ? Number(data.latitude ?? data.lat) : null,
    longitude: data.longitude != null || data.lon != null ? Number(data.longitude ?? data.lon) : null,
  };
}

async function tryEnrichFromGoogleGeocoding(lat, lon) {
  if (!GOOGLE_GEOCODING_API_KEY) return {};
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return {};

  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("latlng", `${lat},${lon}`);
  url.searchParams.set("key", GOOGLE_GEOCODING_API_KEY);

  const data = await fetchJsonWithTimeout(url.toString(), 2500);
  if (!data || data.status !== "OK" || !Array.isArray(data.results)) return {};

  const getComponent = (components, type) => {
    if (!Array.isArray(components)) return null;
    for (const c of components) {
      if (c && Array.isArray(c.types) && c.types.includes(type)) return c;
    }
    return null;
  };

  const hasAny = (components, types) => {
    if (!Array.isArray(types)) return false;
    for (const t of types) {
      if (getComponent(components, t)) return true;
    }
    return false;
  };

  const isPlusCodeAddress = (addr) => {
    const s = asTrimmedString(addr);
    if (!s) return false;
    // e.g. "QWX3+548, Sector B, ..." (plus codes)
    return /^[A-Z0-9]{3,8}\+[A-Z0-9]{2,8}\b/.test(s.toUpperCase());
  };

  const stripPlusCodePrefix = (addr) => {
    const s = asTrimmedString(addr);
    if (!s) return null;
    if (!isPlusCodeAddress(s)) return s;
    const idx = s.indexOf(",");
    if (idx === -1) return s;
    return s.slice(idx + 1).trim();
  };

  // Prefer the most detailed result that has sublocality/neighborhood info.
  const preferTypes = [
    "premise",
    "neighborhood",
    "sublocality_level_5",
    "sublocality_level_4",
    "sublocality_level_3",
    "sublocality_level_2",
    "sublocality_level_1",
    "sublocality",
  ];

  const best =
    data.results.find((r) => hasAny(r.address_components, preferTypes) && !isPlusCodeAddress(r.formatted_address)) ||
    data.results.find((r) => hasAny(r.address_components, preferTypes)) ||
    data.results.find((r) => getComponent(r.address_components, "locality") && !isPlusCodeAddress(r.formatted_address)) ||
    data.results.find((r) => getComponent(r.address_components, "locality")) ||
    data.results.find((r) => getComponent(r.address_components, "country") && !isPlusCodeAddress(r.formatted_address)) ||
    data.results.find((r) => getComponent(r.address_components, "country")) ||
    data.results[0];
  if (!best) return {};

  const comps = best.address_components || [];
  // Fine-grained locality: collect multiple sublocality levels to get strings
  // like "LDA Colony, Bargawan (Sector B)".
  const subParts = [];
  const pushPart = (s) => {
    const v = asTrimmedString(s);
    if (!v) return;
    if (!subParts.includes(v)) subParts.push(v);
  };

  pushPart(getComponent(comps, "premise")?.long_name);
  pushPart(getComponent(comps, "neighborhood")?.long_name);
  // Add the smallest areas first, then broader ones.
  pushPart(getComponent(comps, "sublocality_level_5")?.long_name);
  pushPart(getComponent(comps, "sublocality_level_4")?.long_name);
  pushPart(getComponent(comps, "sublocality_level_3")?.long_name);
  pushPart(getComponent(comps, "sublocality_level_2")?.long_name);
  pushPart(getComponent(comps, "sublocality_level_1")?.long_name);
  pushPart(getComponent(comps, "sublocality")?.long_name);

  // City-level locality (Ghaziabad / etc)
  const cityLocality =
    getComponent(comps, "locality") ||
    getComponent(comps, "postal_town") ||
    getComponent(comps, "administrative_area_level_2");
  const region = getComponent(comps, "administrative_area_level_1");
  const country = getComponent(comps, "country");
  const postal = getComponent(comps, "postal_code");

  return {
    formattedAddress: stripPlusCodePrefix(best.formatted_address) || null,
    locality: subParts.length ? subParts.join(", ") : null,
    city: cityLocality?.long_name || null,
    region: region?.long_name || null,
    country: country?.long_name || null,
    countryCode: country?.short_name || null,
    postal: postal?.long_name || null,
  };
}

function extractDeviceLabel(v) {
  try {
    const isGenericPlatformLabel = (value) => {
      const s = asTrimmedString(value).toLowerCase();
      if (!s) return true;
      return /^(linux|linux\s+x86_64|linux\s+armv8l|windows|windows\s+nt|macintosh|mac\s*os|android|ios)$/.test(s);
    };

    if (v?.uaData?.model) return asTrimmedString(v.uaData.model);
    if (Array.isArray(v?.uaData?.brands) && v.uaData.brands.length) {
      const brands = v.uaData.brands
        .map((b) => asTrimmedString(b?.brand || b))
        .filter(Boolean)
        .filter((b) => !/not\s*a\W*brand/i.test(b));
      // Prefer human brands over Chromium tokens
      const prefer =
        brands.find((b) => /google\s*chrome/i.test(b)) ||
        brands.find((b) => /chrome/i.test(b) && !/chromium/i.test(b)) ||
        brands.find((b) => /safari/i.test(b) && !/mobile\s*safari/i.test(b)) ||
        brands.find((b) => !/chromium/i.test(b)) ||
        brands[0];
      if (prefer) return prefer;
    }
    if (v?.deviceBrand && v?.deviceModel) return `${asTrimmedString(v.deviceBrand)} ${asTrimmedString(v.deviceModel)}`.trim();
    if (v?.deviceModel) return asTrimmedString(v.deviceModel);
    if (v?.deviceBrand) return asTrimmedString(v.deviceBrand);
    if (v?.deviceLabel) return asTrimmedString(v.deviceLabel);
    if (v?.platform && !isGenericPlatformLabel(v.platform)) return asTrimmedString(v.platform);
    return "Other";
  } catch {
    return "Other";
  }
}

function detectBotFromPayload(payload) {
  try {
    const ua = asTrimmedString(payload?.userAgent).toLowerCase();
    const meta = payload?.meta && typeof payload.meta === "object" ? payload.meta : null;
    const webdriver = meta && meta.webdriver === true;
    const uaData = payload?.uaData && typeof payload.uaData === "object" ? payload.uaData : null;
    const uaDataBrands = Array.isArray(payload?.uaData?.brands)
      ? payload.uaData.brands.map((b) => asTrimmedString(b?.brand || b).toLowerCase()).filter(Boolean)
      : [];
    const hasOnlyNotABrand = uaDataBrands.length > 0 && uaDataBrands.every((b) => /not\s*a\W*brand/i.test(b));
    const hasStableDeviceIdentity = Boolean(asTrimmedString(payload?.deviceId) || asTrimmedString(payload?.deviceFingerprint));

    const platformFamily = (value) => {
      const normalized = asTrimmedString(value).toLowerCase();
      if (!normalized) return "";
      if (/android/.test(normalized)) return "android";
      if (/iphone|ipad|ipod|\bios\b|cpu (?:iphone )?os/.test(normalized)) return "ios";
      if (/windows|win32|win64/.test(normalized)) return "windows";
      if (/macintosh|mac os|macos/.test(normalized)) return "macos";
      if (/linux|x11/.test(normalized)) return "linux";
      return "";
    };
    const uaPlatform = platformFamily(ua);
    const hintedPlatform = platformFamily(uaData?.platform);
    if (uaPlatform && hintedPlatform && uaPlatform !== hintedPlatform) {
      return { isBot: true, reason: "ua_client_hints_platform_mismatch" };
    }

    const uaChromeMajor = Number(ua.match(/(?:chrome|chromium)\/(\d+)/i)?.[1]);
    const hintedChromeBrand = Array.isArray(uaData?.brands)
      ? uaData.brands.find((brand) => /google chrome|chromium/i.test(asTrimmedString(brand?.brand || brand)))
      : null;
    const hintedChromeMajor = Number(asTrimmedString(hintedChromeBrand?.version).match(/^\d+/)?.[0]);
    if (
      Number.isFinite(uaChromeMajor) &&
      Number.isFinite(hintedChromeMajor) &&
      Math.abs(uaChromeMajor - hintedChromeMajor) > 5
    ) {
      return { isBot: true, reason: "ua_client_hints_version_mismatch" };
    }

    // High-signal automation indicators
    if (ua.includes("headlesschrome")) return { isBot: true, reason: "headlesschrome" };
    if (webdriver) return { isBot: true, reason: "webdriver" };
    if (ua.includes("phantomjs")) return { isBot: true, reason: "phantomjs" };
    if (ua.includes("slimerjs")) return { isBot: true, reason: "slimerjs" };

    // Common automation / scraping tool markers
    const markers = [
      "puppeteer",
      "playwright",
      "selenium",
      "cypress",
      "lighthouse",
      "pagespeed",
      "node-fetch",
      "python-requests",
      "aiohttp",
      "httpclient",
      "go-http-client",
      "okhttp",
      "curl",
      "wget",
      "spider",
      "crawler",
      "crawl",
      "bot",
      "slurp",
      "bingpreview",
      "facebookexternalhit",
      "telegrambot",
      "discordbot",
    ];
    for (const m of markers) {
      if (ua.includes(m)) return { isBot: true, reason: m };
    }

    // Spoofed desktop-Linux Chrome traffic without stable identity is typically automation.
    if (/\(x11;\s*linux\s*(x86_64|armv8l)\)/i.test(ua) && !ua.includes("mobile") && !hasStableDeviceIdentity) {
      return { isBot: true, reason: "x11_linux_no_identity" };
    }

    if (hasOnlyNotABrand && !hasStableDeviceIdentity) {
      return { isBot: true, reason: "not_a_brand_only" };
    }

    return { isBot: false, reason: "" };
  } catch {
    return { isBot: false, reason: "" };
  }
}

export async function POST(request) {
  try {
    if (!hasMongoEnv()) {
      return NextResponse.json({ ok: true, skipped: "missing_mongo_env" });
    }

    const body = await request.json().catch(() => ({}));

    const ipHeader = getClientIpFromRequest(request) || null;
    const uaHeader = request.headers.get("user-agent") || null;

    const incomingUserAgent = body.ua || body.userAgent || uaHeader || "";
    const incomingBot = detectBotFromPayload({
      userAgent: incomingUserAgent,
      meta: body.meta,
      uaData: body.uaData,
      deviceId: body.deviceId,
      deviceFingerprint: body.deviceFingerprint,
    });
    if (incomingBot.isBot || !isLikelyHumanBrowserUA(incomingUserAgent)) {
      return NextResponse.json({ ok: true, skipped: "non_human_or_automated_traffic" });
    }

    if (!checkAndRecordVisitorRate(ipHeader)) {
      await logBlockedVisitorAttempt({ request, body, reason: "rate_limited", status: 429 });
      return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
    }

    const turnstile = await verifyTurnstileToken(body.turnstileToken, ipHeader);
    const softModeAllowsMissingToken =
      TURNSTILE_ENFORCEMENT_MODE !== "strict" &&
      turnstile.reason === "missing_turnstile_token" &&
      !incomingBot.isBot &&
      isLikelyHumanBrowserUA(incomingUserAgent) &&
      asTrimmedString(body.deviceId).length >= 16 &&
      Boolean(asTrimmedString(body.platform)) &&
      Boolean(asTrimmedString(body.timezone)) &&
      Array.isArray(body.languages) &&
      body.languages.length > 0 &&
      Boolean(asTrimmedString(body.screenSize)) &&
      body?.meta?.webdriver !== true;
    const turnstileBypassed = !turnstile.ok && softModeAllowsMissingToken;
    if (!turnstile.ok) {
      if (!turnstileBypassed) {
        await logBlockedVisitorAttempt({ request, body, reason: turnstile.reason || "turnstile_failed", status: 403 });
        return NextResponse.json({ ok: false, error: "turnstile_failed" }, { status: 403 });
      }
    }

    const col = await getVisitorsCollection();
    const payload = {
      ip: body.ip || ipHeader || null,
      locality: body.locality || null,
      formattedAddress: body.formattedAddress || null,
      city: body.city || null,
      region: body.region || null,
      country: body.country || null,
      countryCode: body.countryCode || null,
      postal: body.postal || null,
      latitude: body.latitude ?? null,
      longitude: body.longitude ?? null,

      userAgent: body.ua || body.userAgent || uaHeader || null,
      deviceId: body.deviceId || null,
      uaData: body.uaData || null,
      platform: body.platform || null,
      languages: body.languages || null,
      timezone: body.timezone || null,
      screenSize: body.screenSize || null,
      hwConcurrency: body.hwConcurrency || null,
      deviceMemory: body.deviceMemory || null,
      touchPoints: body.touchPoints || null,
      createdAt: body.createdAt ? new Date(body.createdAt) : new Date(),
      meta: body.meta || null,
      antiBot: {
        turnstileVerified: turnstile.ok,
        turnstileBypassed,
        turnstileReason: turnstile.reason,
        turnstileEnforcementMode: TURNSTILE_ENFORCEMENT_MODE,
      },
      humanVerified: Boolean(turnstile.ok),
      humanQualified: Boolean(turnstile.ok || turnstileBypassed),
    };

    const serverDeviceFingerprint = buildDeviceFingerprint(payload);
    if (serverDeviceFingerprint) payload.deviceFingerprint = serverDeviceFingerprint;

    const excludedDeviceIds = getExcludedDeviceIdsSet();
    const excludedUserAgents = getExcludedUserAgentTerms();
    const normalizedDeviceId = normalizeDeviceId(payload.deviceId);
    const normalizedUA = asTrimmedString(payload.userAgent).toLowerCase();

    // Optional hard exclude for your own/test devices via env var.
    if (normalizedDeviceId && excludedDeviceIds.has(normalizedDeviceId)) {
      return NextResponse.json({ ok: true, skipped: "excluded_device" });
    }

    // Optional hard exclude by UA term (useful if the same phone has multiple localStorage/deviceIds).
    if (normalizedUA && excludedUserAgents.some((term) => term && normalizedUA.includes(term))) {
      return NextResponse.json({ ok: true, skipped: "excluded_user_agent" });
    }

    // Avoid over-counting the same device repeatedly in a short window.
    if ((payload.deviceId || payload.deviceFingerprint) && Number.isFinite(VISITOR_DEVICE_COOLDOWN_MS) && VISITOR_DEVICE_COOLDOWN_MS > 0) {
      const recentCutoff = new Date(Date.now() - VISITOR_DEVICE_COOLDOWN_MS);
      const cooldownIdentityOr = [];
      if (payload.deviceId) cooldownIdentityOr.push({ deviceId: payload.deviceId });
      if (payload.deviceFingerprint) cooldownIdentityOr.push({ deviceFingerprint: payload.deviceFingerprint });

      const recentSameDevice = await col.findOne(
        {
          ...(cooldownIdentityOr.length ? { $or: cooldownIdentityOr } : {}),
          createdAt: { $gte: recentCutoff },
          isBot: { $ne: true },
        },
        {
          projection: {
            _id: 1,
            locality: 1,
            city: 1,
            region: 1,
            country: 1,
            countryCode: 1,
            postal: 1,
            latitude: 1,
            longitude: 1,
            formattedAddress: 1,
            uaData: 1,
            deviceBrand: 1,
            deviceModel: 1,
            deviceLabel: 1,
            platform: 1,
            timezone: 1,
            screenSize: 1,
            hwConcurrency: 1,
            deviceMemory: 1,
            touchPoints: 1,
            antiBot: 1,
          },
          sort: { createdAt: -1 },
        }
      );
      if (recentSameDevice) {
        const now = new Date();
        const firstNonEmpty = (...values) => values.find((v) => asTrimmedString(v)) || null;

        const mergedSet = {
          createdAt: now,
          lastSeenAt: now,
          locality: firstNonEmpty(payload.locality, recentSameDevice.locality),
          city: firstNonEmpty(payload.city, recentSameDevice.city),
          region: firstNonEmpty(payload.region, recentSameDevice.region),
          country: firstNonEmpty(payload.country, recentSameDevice.country),
          countryCode: firstNonEmpty(payload.countryCode, recentSameDevice.countryCode),
          postal: firstNonEmpty(payload.postal, recentSameDevice.postal),
          formattedAddress: firstNonEmpty(payload.formattedAddress, recentSameDevice.formattedAddress),
          latitude: Number.isFinite(toFiniteNumber(payload.latitude)) ? toFiniteNumber(payload.latitude) : recentSameDevice.latitude ?? null,
          longitude: Number.isFinite(toFiniteNumber(payload.longitude)) ? toFiniteNumber(payload.longitude) : recentSameDevice.longitude ?? null,
          uaData: payload.uaData || recentSameDevice.uaData || null,
          deviceBrand: firstNonEmpty(payload.deviceBrand, recentSameDevice.deviceBrand),
          deviceModel: firstNonEmpty(payload.deviceModel, recentSameDevice.deviceModel),
          deviceLabel: firstNonEmpty(payload.deviceLabel, recentSameDevice.deviceLabel),
          platform: firstNonEmpty(payload.platform, recentSameDevice.platform),
          timezone: firstNonEmpty(payload.timezone, recentSameDevice.timezone),
          screenSize: firstNonEmpty(payload.screenSize, recentSameDevice.screenSize),
          hwConcurrency:
            Number.isFinite(toFiniteNumber(payload.hwConcurrency))
              ? toFiniteNumber(payload.hwConcurrency)
              : recentSameDevice.hwConcurrency ?? null,
          deviceMemory:
            Number.isFinite(toFiniteNumber(payload.deviceMemory))
              ? toFiniteNumber(payload.deviceMemory)
              : recentSameDevice.deviceMemory ?? null,
          touchPoints:
            Number.isFinite(toFiniteNumber(payload.touchPoints))
              ? toFiniteNumber(payload.touchPoints)
              : recentSameDevice.touchPoints ?? null,
          antiBot: {
            ...(recentSameDevice.antiBot && typeof recentSameDevice.antiBot === "object" ? recentSameDevice.antiBot : {}),
            turnstileVerified: turnstile.ok,
            turnstileBypassed,
            turnstileReason: turnstile.reason,
            turnstileEnforcementMode: TURNSTILE_ENFORCEMENT_MODE,
          },
          humanVerified: Boolean(turnstile.ok),
          humanQualified: Boolean(turnstile.ok || turnstileBypassed),
        };

        await col.updateOne(
          { _id: recentSameDevice._id },
          {
            $set: mergedSet,
            $inc: { hitCount: 1 },
          }
        );

        return NextResponse.json({ ok: true, merged: "recent_device" });
      }
    }

    const bot = detectBotFromPayload(payload);
    payload.isBot = Boolean(bot.isBot);
    payload.botReason = bot.isBot ? bot.reason || "" : "";
    payload.hitCount = 1;
    payload.lastSeenAt = payload.createdAt;

    // Best-effort IP enrichment
    if (payload.ip && (!payload.city || !payload.country || payload.latitude == null || payload.longitude == null)) {
      const geo = await tryEnrichFromIP(payload.ip).catch(() => ({}));
      if (!payload.city && geo.city) payload.city = geo.city;
      if (!payload.region && geo.region) payload.region = geo.region;
      if (!payload.country && geo.country) payload.country = geo.country;
      if (!payload.countryCode && geo.countryCode) payload.countryCode = geo.countryCode;
      if (!payload.postal && geo.postal) payload.postal = geo.postal;
      if (payload.latitude == null && geo.latitude != null) payload.latitude = geo.latitude;
      if (payload.longitude == null && geo.longitude != null) payload.longitude = geo.longitude;
    }

    // Optional Google reverse geocoding (only fills missing fields)
    const lat = toFiniteNumber(payload.latitude);
    const lon = toFiniteNumber(payload.longitude);
    const geoSource = payload?.meta && typeof payload.meta === "object" ? asTrimmedString(payload.meta.geoSource) : "";
    const hasBrowserGeo = geoSource.toLowerCase() === "browser" && Number.isFinite(lat) && Number.isFinite(lon);
    if (
      GOOGLE_GEOCODING_API_KEY &&
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      (!payload.formattedAddress ||
        !payload.locality ||
        !payload.city ||
        !payload.region ||
        !payload.country ||
        !payload.countryCode ||
        !payload.postal)
    ) {
      const geo = await tryEnrichFromGoogleGeocoding(lat, lon).catch(() => ({}));
      if (!payload.formattedAddress && geo.formattedAddress) payload.formattedAddress = geo.formattedAddress;
      if (!payload.locality && geo.locality) payload.locality = geo.locality;

      // If we have browser/GPS coordinates, Google geocoding is typically more reliable than IP city/region.
      // Allow it to override conflicting IP-derived values to avoid mixed locations.
      if (hasBrowserGeo) {
        if (geo.locality) payload.locality = geo.locality;
        if (geo.city) payload.city = geo.city;
        if (geo.region) payload.region = geo.region;
        if (geo.country) payload.country = geo.country;
        if (geo.countryCode) payload.countryCode = geo.countryCode;
        if (geo.postal) payload.postal = geo.postal;
      }

      if (geo.city) {
        const currentCity = asTrimmedString(payload.city);
        const currentRegion = asTrimmedString(payload.region);
        const currentCountry = asTrimmedString(payload.country);
        const citySeemsBad =
          !currentCity ||
          isClearlyBadPlaceValue(currentCity) ||
          isShortCodeLike(currentCity) ||
          normalizeCityRegionCountry(currentCity) === normalizeCityRegionCountry(currentRegion) ||
          normalizeCityRegionCountry(currentCity) === normalizeCityRegionCountry(currentCountry);
        if (!hasBrowserGeo && citySeemsBad) payload.city = geo.city;
      }

      if (geo.region) {
        const current = asTrimmedString(payload.region);
        const candidate = asTrimmedString(geo.region);
        const shouldUpgrade =
          !current ||
          isClearlyBadPlaceValue(current) ||
          (isShortCodeLike(current) && candidate && candidate.length >= 4);
        if (!hasBrowserGeo && shouldUpgrade) payload.region = geo.region;
      }

      if (geo.country) {
        const current = asTrimmedString(payload.country);
        const candidate = asTrimmedString(geo.country);
        const shouldUpgrade =
          !current ||
          isClearlyBadPlaceValue(current) ||
          (isShortCodeLike(current) && candidate && candidate.length >= 4);
        if (!hasBrowserGeo && shouldUpgrade) payload.country = geo.country;
      }
      if (!payload.countryCode && geo.countryCode) payload.countryCode = geo.countryCode;
      if (!payload.postal && geo.postal) payload.postal = geo.postal;
    }

    await col.insertOne(payload);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("visitors POST error:", err && err.stack ? err.stack : err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    if (!hasMongoEnv()) {
      return NextResponse.json({
        visitors: [],
        totalRecent: 0,
        raw: false,
        uniqueCount: 0,
        totalToday: 0,
        uniqueToday: 0,
        totalLast24h: 0,
        uniqueDevicesLast24h: 0,
        countsByLocation: [],
        countsByDevice: [],
        googleGeocodingEnabled: Boolean(process.env.GOOGLE_GEOCODING_API_KEY || process.env.GOOGLE_MAPS_API_KEY),
        botsIncluded: false,
        dbUnavailable: true,
      });
    }

    const col = await getVisitorsCollection();

    const url = new URL(request.url);
    const rawRequested = url.searchParams.get("raw") === "1" || url.searchParams.get("raw") === "true";
    const includeBots = url.searchParams.get("bots") === "1" || url.searchParams.get("bots") === "true";
    const requestedLimit = Math.min(
      Math.max(parseInt(url.searchParams.get("limit") || "500", 10) || 500, 1),
      5000
    );
    const widgetLimit = Math.min(
      Math.max(parseInt(url.searchParams.get("widgetLimit") || "25", 10) || 25, 1),
      100
    );
    const detailsRequested = url.searchParams.get("details") === "1" || url.searchParams.get("details") === "true";
    const detailsLimit = Math.min(Math.max(parseInt(url.searchParams.get("detailsLimit") || "50", 10) || 50, 1), 500);
    const detailsOffset = Math.max(parseInt(url.searchParams.get("detailsOffset") || "0", 10) || 0, 0);
    const detailsSortOldest = url.searchParams.get("sort") === "oldest";
    const detailsCountry = asTrimmedString(url.searchParams.get("country"));
    const detailsDevice = asTrimmedString(url.searchParams.get("device"));
    const detailsQuery = asTrimmedString(url.searchParams.get("q"));
    const fromDate = parseDateParam(url.searchParams.get("from"));
    const toDate = parseDateParam(url.searchParams.get("to"));
    const allowRaw = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_SHOW_RAW === "1";

    // Legacy bot filtering: old rows may not have isBot yet, so also filter by UA signatures.
    // Keep this regex conservative (avoid matching normal browsers).
    const botUASignature = /(headless\s*chrome|puppeteer|playwright|selenium|cypress|lighthouse|pagespeed|phantomjs|slimerjs|bingpreview|facebookexternalhit|telegrambot|discordbot|python-requests|aiohttp|curl|wget|httpclient|go-http-client|spider|crawler|bot|slurp)/i;
    const humanBrowserUASignature = /(mozilla|chrome|safari|firefox|edg|opr)/i;
    const botFilter = includeBots
      ? {}
      : {
          $and: [
            { isBot: { $ne: true } },
            // Keep bot-screened legacy visits and qualified browser fallback visits.
            { $or: [{ humanQualified: true }, { humanQualified: { $exists: false } }] },
            { "meta.webdriver": { $ne: true } },
            { userAgent: { $regex: humanBrowserUASignature, $not: botUASignature } },
            {
              $nor: [
                { userAgent: /windows nt/i, "uaData.platform": /linux|android|mac/i },
                { userAgent: /android/i, "uaData.platform": /windows|linux|mac/i },
                { userAgent: /(?:x11;\s*)?linux/i, "uaData.platform": /windows|android|mac/i },
                { userAgent: /(?:macintosh|mac os x)/i, "uaData.platform": /windows|linux|android/i },
              ],
            },
          ],
        };

    const excludedDeviceIds = Array.from(getExcludedDeviceIdsSet());
    const excludedUserAgents = getExcludedUserAgentTerms();

    const excludedDeviceFilter = excludedDeviceIds.length
      ? {
          deviceId: {
            $not: {
              $in: excludedDeviceIds.map((id) => new RegExp(`^${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")),
            },
          },
        }
      : {};

    const excludedUAFilter = excludedUserAgents.length
      ? {
          userAgent: {
            $not: {
              $in: excludedUserAgents.map((term) => new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")),
            },
          },
        }
      : {};

    const baseFilterMongo = {
      ...botFilter,
      ...excludedDeviceFilter,
      ...excludedUAFilter,
    };

    const detailsFilterMongo = {
      ...baseFilterMongo,
    };

    if (fromDate || toDate) {
      const createdAt = {};
      if (fromDate) createdAt.$gte = fromDate;
      if (toDate) createdAt.$lte = toDate;
      addAndClause(detailsFilterMongo, { createdAt });
    }

    if (detailsCountry) {
      addAndClause(detailsFilterMongo, {
        $or: [
          { country: { $regex: escapeRegex(detailsCountry), $options: "i" } },
          { countryCode: { $regex: escapeRegex(detailsCountry), $options: "i" } },
        ],
      });
    }

    if (detailsDevice) {
      addAndClause(detailsFilterMongo, {
        $or: [
          { deviceBrand: { $regex: escapeRegex(detailsDevice), $options: "i" } },
          { deviceModel: { $regex: escapeRegex(detailsDevice), $options: "i" } },
          { deviceLabel: { $regex: escapeRegex(detailsDevice), $options: "i" } },
          { userAgent: { $regex: escapeRegex(detailsDevice), $options: "i" } },
        ],
      });
    }

    if (detailsQuery) {
      addAndClause(detailsFilterMongo, {
        $or: [
          { locality: { $regex: escapeRegex(detailsQuery), $options: "i" } },
          { city: { $regex: escapeRegex(detailsQuery), $options: "i" } },
          { region: { $regex: escapeRegex(detailsQuery), $options: "i" } },
          { country: { $regex: escapeRegex(detailsQuery), $options: "i" } },
          { postal: { $regex: escapeRegex(detailsQuery), $options: "i" } },
          { userAgent: { $regex: escapeRegex(detailsQuery), $options: "i" } },
        ],
      });
    }

    const looksLikeBot = (v) => {
      if (v?.humanQualified === false) return true;
      if (v?.isBot === true) return true;
      const ua = asTrimmedString(v?.userAgent).toLowerCase();
      if (botUASignature.test(ua)) return true;
      if (!humanBrowserUASignature.test(ua)) return true;
      const meta = v?.meta && typeof v.meta === "object" ? v.meta : null;
      if (meta && meta.webdriver === true) return true;
      const detected = detectBotFromPayload({
        userAgent: v?.userAgent,
        meta: v?.meta,
        uaData: v?.uaData,
        deviceId: v?.deviceId,
        deviceFingerprint: v?.deviceFingerprint,
        platform: v?.platform,
      });
      return Boolean(detected?.isBot);
    };

    const filterBotsIfNeeded = (arr) => {
      if (includeBots) return arr;
      return Array.isArray(arr) ? arr.filter((v) => !looksLikeBot(v)) : [];
    };

    const recentAll = await col.find(baseFilterMongo).sort({ createdAt: -1 }).limit(500).toArray();
    const recent = filterBotsIfNeeded(recentAll);

    let rawRecent = null;
    if (rawRequested && allowRaw) {
      const rawAll = await col.find(baseFilterMongo).sort({ createdAt: -1 }).limit(requestedLimit).toArray();
      rawRecent = filterBotsIfNeeded(rawAll);
    }

    const totalRecent = await col.countDocuments(baseFilterMongo).catch(() => 0);

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const totalToday = await col
      .countDocuments({ ...baseFilterMongo, createdAt: { $gte: startOfDay, $lte: endOfDay } })
      .catch(() => 0);

    const startLast24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const totalLast24h = await col
      .countDocuments({ ...baseFilterMongo, createdAt: { $gte: startLast24h, $lte: now } })
      .catch(() => 0);

    const uniqueDevicesLast24h = await col
      .find(
        { ...baseFilterMongo, createdAt: { $gte: startLast24h, $lte: now } },
        {
          projection: {
            deviceId: 1,
            deviceFingerprint: 1,
            ip: 1,
            userAgent: 1,
            platform: 1,
            timezone: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .limit(5000)
      .toArray()
      .then((rows) => {
        const ids = new Set();
        for (const row of Array.isArray(rows) ? rows : []) {
          const fingerprint = asTrimmedString(row?.deviceFingerprint).toLowerCase();
          if (fingerprint) {
            ids.add(`fp:${fingerprint}`);
            continue;
          }

          const normalizedId = normalizeDeviceId(row?.deviceId);
          if (normalizedId) {
            ids.add(`id:${normalizedId}`);
            continue;
          }

          // Fallback identity for restrictive environments where storage-based
          // deviceId can be unavailable/churn: stable browser fingerprint bucket.
          const ip = asTrimmedString(row?.ip).toLowerCase();
          const ua = asTrimmedString(row?.userAgent).toLowerCase();
          const platform = asTrimmedString(row?.platform).toLowerCase();
          const timezone = asTrimmedString(row?.timezone).toLowerCase();
          const fallback = `${ip}|${ua}|${platform}|${timezone}`;
          if (fallback !== "|||") ids.add(`fp:${fallback}`);
        }
        return ids.size;
      })
      .catch(() => 0);

    // Location counts (based on the recent window)
    const locationMap = new Map();
    for (const v of recent) {
      const postalNorm = normalizePostal(v?.postal);
      const localityNorm = normalizeCityRegionCountry(v?.locality);
      const cityNorm = normalizeCityRegionCountry(v?.city);
      const regionNorm = normalizeCityRegionCountry(v?.region);
      const countryNorm = normalizeCityRegionCountry(v?.country);
      if (!postalNorm && !localityNorm && !cityNorm && !regionNorm && !countryNorm) continue;

      const key = `${postalNorm}::${localityNorm}::${cityNorm}::${regionNorm}::${countryNorm}`;
      const existing = locationMap.get(key) || {
        key,
        postal: v?.postal || null,
        locality: v?.locality || null,
        city: v?.city || null,
        region: v?.region || null,
        country: v?.country || null,
        count: 0,
        brands: new Map(),
      };
      existing.count += 1;
      const label = extractDeviceLabel(v);
      if (label) existing.brands.set(label, (existing.brands.get(label) || 0) + 1);
      locationMap.set(key, existing);
    }

    let countsByLocation = Array.from(locationMap.values())
      .map((c) => {
        const brandsArr = Array.from(c.brands.entries())
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10);
        return { ...c, brands: brandsArr };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 200);

    const countsByDevice = [];

    let details = [];
    let detailsTotal = 0;
    if (detailsRequested) {
      detailsTotal = await col.countDocuments(detailsFilterMongo).catch(() => 0);
      const detailRows = await col
        .find(detailsFilterMongo, {
          projection: {
            ip: 1,
            locality: 1,
            formattedAddress: 1,
            city: 1,
            region: 1,
            country: 1,
            countryCode: 1,
            postal: 1,
            latitude: 1,
            longitude: 1,
            userAgent: 1,
            deviceId: 1,
            deviceFingerprint: 1,
            uaData: 1,
            parsed: 1,
            deviceLabel: 1,
            deviceBrand: 1,
            deviceModel: 1,
            deviceCategory: 1,
            platform: 1,
            languages: 1,
            timezone: 1,
            screenSize: 1,
            hwConcurrency: 1,
            deviceMemory: 1,
            touchPoints: 1,
            createdAt: 1,
            isBot: 1,
            botReason: 1,
            humanVerified: 1,
            humanQualified: 1,
          },
        })
        .sort({ createdAt: detailsSortOldest ? 1 : -1 })
        .skip(detailsOffset)
        .limit(detailsLimit)
        .toArray()
        .catch(() => []);

      details = filterBotsIfNeeded(detailRows).map((row) => buildVisitorDetail(row));
    }

    // Unique visitor entries for widget (dedupe by identity first so valid
    // visitors in the same city are not collapsed into one row)
    const seen = new Set();
    const unique = [];
    for (const v of recent) {
      const postalNorm = normalizePostal(v?.postal);
      const localityNorm = normalizeCityRegionCountry(v?.locality);
      const cityNorm = normalizeCityRegionCountry(v?.city);
      const regionNorm = normalizeCityRegionCountry(v?.region);
      const countryNorm = normalizeCityRegionCountry(v?.country);
      const hasLocation = Boolean(postalNorm || localityNorm || cityNorm || regionNorm || countryNorm);

      const normalizedDeviceId = normalizeDeviceId(v?.deviceId);
      const normalizedFingerprint = asTrimmedString(v?.deviceFingerprint).toLowerCase();
      const fallbackComposite = (() => {
        const ip = asTrimmedString(v?.ip).toLowerCase();
        const ua = asTrimmedString(v?.userAgent).toLowerCase();
        const platform = asTrimmedString(v?.platform).toLowerCase();
        const timezone = asTrimmedString(v?.timezone).toLowerCase();
        const composite = `${ip}|${ua}|${platform}|${timezone}`;
        return composite === "|||" ? "" : composite;
      })();

      const identityKey = normalizedDeviceId
        ? `id:${normalizedDeviceId}`
        : normalizedFingerprint
          ? `fp:${normalizedFingerprint}`
          : fallbackComposite
            ? `fallback:${fallbackComposite}`
            : `doc:${asTrimmedString(v?._id).toLowerCase()}`;

      const locationKey = hasLocation
        ? `${postalNorm}::${localityNorm}::${cityNorm}::${regionNorm}::${countryNorm}`
        : "unknown";

      const key = identityKey || `loc:${locationKey}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const count = locationMap.get(locationKey)?.count || v?.hitCount || 1;
      unique.push({ ...v, locationCount: count });
      if (unique.length >= widgetLimit) break;
    }

    // Best-effort repair for older mixed-location rows:
    // if the record has browser GPS coordinates and Google geocoding is enabled,
    // re-geocode a few entries and persist corrected city/region/country/postal.
    if (GOOGLE_GEOCODING_API_KEY && unique.length) {
      const repairCandidates = unique
        .filter((v) => {
          const lat = toFiniteNumber(v?.latitude);
          const lon = toFiniteNumber(v?.longitude);
          const source = v?.meta && typeof v.meta === "object" ? asTrimmedString(v.meta.geoSource).toLowerCase() : "";
          return source === "browser" && Number.isFinite(lat) && Number.isFinite(lon);
        })
        .slice(0, 3);

      if (repairCandidates.length) {
        const repaired = [];
        for (const v of repairCandidates) {
          const lat = toFiniteNumber(v?.latitude);
          const lon = toFiniteNumber(v?.longitude);
          const geo = await tryEnrichFromGoogleGeocoding(lat, lon).catch(() => ({}));
          if (!geo || (!geo.city && !geo.region && !geo.country && !geo.postal && !geo.locality && !geo.formattedAddress)) continue;

          // update in-memory response object
          repaired.push({ _id: v._id, geo });
        }

        if (repaired.length) {
          // apply to response
          for (const r of repaired) {
            const idx = unique.findIndex((u) => String(u._id) === String(r._id));
            if (idx === -1) continue;
            const geo = r.geo || {};
            unique[idx] = {
              ...unique[idx],
              formattedAddress: geo.formattedAddress || unique[idx].formattedAddress,
              locality: geo.locality || unique[idx].locality,
              city: geo.city || unique[idx].city,
              region: geo.region || unique[idx].region,
              country: geo.country || unique[idx].country,
              countryCode: geo.countryCode || unique[idx].countryCode,
              postal: geo.postal || unique[idx].postal,
            };
          }

          // persist corrections (best effort)
          try {
            const ops = repaired.map((r) => {
              const geo = r.geo || {};
              const $set = {};
              if (geo.formattedAddress) $set.formattedAddress = geo.formattedAddress;
              if (geo.locality) $set.locality = geo.locality;
              if (geo.city) $set.city = geo.city;
              if (geo.region) $set.region = geo.region;
              if (geo.country) $set.country = geo.country;
              if (geo.countryCode) $set.countryCode = geo.countryCode;
              if (geo.postal) $set.postal = geo.postal;
              return Object.keys($set).length
                ? { updateOne: { filter: { _id: r._id }, update: { $set } } }
                : null;
            }).filter(Boolean);
            if (ops.length) await col.bulkWrite(ops, { ordered: false });
          } catch {
            // ignore persistence errors
          }
        }
      }
    }

    // Unique today based on device identity, closer to analytics visitor semantics.
    const uniqueToday = await col
      .find(
        { ...baseFilterMongo, createdAt: { $gte: startOfDay, $lte: endOfDay } },
        {
          projection: {
            deviceId: 1,
            deviceFingerprint: 1,
            ip: 1,
            userAgent: 1,
            platform: 1,
            timezone: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .limit(5000)
      .toArray()
      .then((rows) => {
        const ids = new Set();
        for (const row of Array.isArray(rows) ? rows : []) {
          const fingerprint = asTrimmedString(row?.deviceFingerprint).toLowerCase();
          if (fingerprint) {
            ids.add(`fp:${fingerprint}`);
            continue;
          }

          const normalizedId = normalizeDeviceId(row?.deviceId);
          if (normalizedId) {
            ids.add(`id:${normalizedId}`);
            continue;
          }

          const ip = asTrimmedString(row?.ip).toLowerCase();
          const ua = asTrimmedString(row?.userAgent).toLowerCase();
          const platform = asTrimmedString(row?.platform).toLowerCase();
          const timezone = asTrimmedString(row?.timezone).toLowerCase();
          const fallback = `${ip}|${ua}|${platform}|${timezone}`;
          if (fallback !== "|||") ids.add(`fp:${fallback}`);
        }
        return ids.size;
      })
      .catch(() => 0);

    const response = {
      visitors: rawRecent || unique,
      totalRecent,
      raw: Boolean(rawRecent),
      uniqueCount: unique.length,
      totalToday,
      uniqueToday,
      totalLast24h,
      uniqueDevicesLast24h,
      countsByLocation,
      countsByDevice,
      details,
      detailsRequested,
      detailsPagination: detailsRequested
        ? {
            total: detailsTotal,
            limit: detailsLimit,
            offset: detailsOffset,
            hasMore: detailsOffset + details.length < detailsTotal,
          }
        : null,
      googleGeocodingEnabled: Boolean(process.env.GOOGLE_GEOCODING_API_KEY || process.env.GOOGLE_MAPS_API_KEY),
      botsIncluded: includeBots,
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error("visitors GET error:", err && err.stack ? err.stack : err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
