"use client";
import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";

const ENABLE_POSTAL_LOCALITY_LOOKUP = process.env.NEXT_PUBLIC_ENABLE_POSTAL_LOOKUP === "1";

const formatUTC = (iso) => {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, "0");
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const day = pad(d.getUTCDate());
    const month = months[d.getUTCMonth()];
    const year = d.getUTCFullYear();
    const hour = pad(d.getUTCHours());
    const minute = pad(d.getUTCMinutes());
    const second = pad(d.getUTCSeconds());
    return `${day} ${month} ${year}, ${hour}:${minute}:${second} UTC`;
  } catch (e) {
    return "—";
  }
};

const formatAgo = (iso) => {
  if (!iso) return "just now";
  try {
    const then = new Date(iso).getTime();
    if (!Number.isFinite(then)) return "just now";
    const diffMs = Math.max(0, Date.now() - then);
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins} min${mins > 1 ? "s" : ""} ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hr${hours > 1 ? "s" : ""} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  } catch (e) {
    return "just now";
  }
};

export default function VisitorWidget() {
  const [visitors, setVisitors] = useState([]);
  const [totalRecent, setTotalRecent] = useState(0);
  const [uniqueCount, setUniqueCount] = useState(0);
  const [totalToday, setTotalToday] = useState(0);
  const [uniqueToday, setUniqueToday] = useState(0);
  const [totalLast24h, setTotalLast24h] = useState(0);
  const [uniqueDevicesLast24h, setUniqueDevicesLast24h] = useState(0);
  const [blockedToday, setBlockedToday] = useState(0);
  const [groupLookup, setGroupLookup] = useState({});
  const [brandLookup, setBrandLookup] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [hidden, setHidden] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [rawMode, setRawMode] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [historyList, setHistoryList] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyOffset, setHistoryOffset] = useState(0);
  const [historyLimit, setHistoryLimit] = useState(25);
  const [historyFilters, setHistoryFilters] = useState({ country: "", device: "", q: "" });
  const [dbUnavailable, setDbUnavailable] = useState(false);
  const [pos, setPos] = useState({ x: 24, y: 24 }); // x = left, y = top
  const [dragging, setDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [portalEl, setPortalEl] = useState(null);

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const allowRaw = (process.env.NODE_ENV !== 'production') || process.env.NEXT_PUBLIC_SHOW_RAW === '1';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (secondsLeft !== 0) return;
    setHidden(true);
    const restartTimer = window.setTimeout(() => {
      setSecondsLeft(60);
      setHidden(false);
    }, 60000);
    return () => window.clearTimeout(restartTimer);
  }, [secondsLeft]);

  function extractBrandModel(v) {
    try {
      const isKish = (s) => {
        if (!s) return false;
        try { return /^k(\b|\s|\d)/i.test(String(s).trim()); } catch (e) { return false; }
      };
      const normalize = (lbl, parsed) => {
        if (!lbl) return null;
        let s = String(lbl).replace(/\s*Build\/.+$/i, '').replace(/\s+/g, ' ').trim();
        // opaque uppercase tokens like 23076RN4BI -> fallback to OS or Other
        const compact = s.replace(/\s+/g, '');
        if (/^[A-Z0-9]{5,}$/.test(compact)) {
          if (parsed && parsed.os && parsed.os.name) return parsed.os.name;
          return 'Other';
        }
        return s;
      };

      // prefer server-provided brand+model, then deviceModel, then brand, then deviceLabel, then client hint model
      if (v && v.deviceBrand && v.deviceModel) {
        const brand = normalize(v.deviceBrand, v.parsed || null);
        const modelRaw = String(v.deviceModel || '');
        const model = normalize(modelRaw, v.parsed || null);
        const isOsName = (s) => /\b(windows|linux|android|ios|mac(?:intosh| os)?)\b/i.test(s);
        const isModelLike = (s, brandStr) => {
          if (!s) return false;
          if (isOsName(s)) return false;
          if (/\d/.test(s)) return true; // models usually contain numbers
          if (brandStr && new RegExp(brandStr.replace(/[-\\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'i').test(s)) return true;
          if (/\b(moto|pixel|galaxy|inspiron|xps|oneplus|redmi|mi|iphone|ipad|thinkpad|ideapad)\b/i.test(s)) return true;
          if (s.length > 6) return true; // longer strings are more likely model names
          return false;
        };

        // If model looks like an OS name, show model (e.g. Windows) with category instead of prefixing brand
        if (isOsName(model)) {
          let out = model.charAt(0).toUpperCase() + model.slice(1);
          if (v.deviceCategory === 'pc' && !/\(PC\)$/.test(out)) out = `${out} (PC)`;
          return out;
        }

        // Only combine brand+model when model looks model-like or clearly references the brand
        if (isModelLike(modelRaw, brand)) {
          // Suppress any model that starts with 'K' to avoid confusing entries like 'K 3'
          if (isKish(modelRaw) || isKish(model)) return null;
          let out = `${brand} ${model}`.trim();
          if (v.deviceCategory === 'pc' && !/\(PC\)$/.test(out)) out = `${out} (PC)`;
          return out;
        }

        // Otherwise, prefer brand and optionally add PC tag
        let out = brand;
        if (v.deviceCategory === 'pc' && !/\(PC\)$/.test(out)) out = `${out} (PC)`;
        return out;
      }
      if (v && v.deviceModel) {
        const rawModel = String(v.deviceModel || '');
        if (isKish(rawModel)) return null;
        let out = normalize(rawModel, v.parsed || null);
        if (v.deviceBrand && !out.toLowerCase().includes((v.deviceBrand || '').toLowerCase())) out = `${normalize(v.deviceBrand)} ${out}`;
        if (v.deviceCategory === 'pc' && !/\(PC\)$/.test(out)) out = `${out} (PC)`;
        return out;
      }
      if (v && v.deviceBrand) {
        let out = normalize(v.deviceBrand, v.parsed || null);
        // if deviceLabel exists and looks like a model, include it after the brand
        if (v.deviceLabel && typeof v.deviceLabel === 'string' && v.deviceLabel.trim() && !out.toLowerCase().includes(v.deviceLabel.toLowerCase())) {
          out = `${out} ${normalize(v.deviceLabel, v.parsed || null)}`;
        }
        if (v.deviceCategory === 'pc' && !/\(PC\)$/.test(out)) out = `${out} (PC)`;
        return out;
      }
      if (v && v.deviceLabel) {
        const rawLbl = String(v.deviceLabel || '');
        if (isKish(rawLbl)) return null;
        const lbl = normalize(rawLbl, v.parsed || null);
        // if label contains known brand words, return the brand only
        const low = (lbl || '').toLowerCase();
        if (/dell|inspiron|xps/.test(low)) return 'Dell';
        if (/samsung|galaxy|sm-/.test(low)) return 'Samsung';
        if (/iphone|ipad|apple/.test(low)) return 'Apple';
        if (/pixel|google/.test(low)) return 'Google';
        if (/oneplus/.test(low)) return 'OnePlus';
        if (/redmi|xiaomi|mi |poco/.test(low)) return 'Xiaomi';
        if (/lenovo/.test(low)) return 'Lenovo';
        if (/hp|hewlett-packard/.test(low)) return 'HP';
        return lbl;
      }
      // prefer structured client hint model
      if (v && v.uaData && v.uaData.model) return v.uaData.model;
      // attempt to parse model from the user-agent parenthetical first (e.g. "Linux; Android 13; moto g82 5G Build/...")
      const uaStr = (v && (v.ua || v.userAgent || v.userAgentString || '')) ? (v.ua || v.userAgent || v.userAgentString) : '';
      if (uaStr) {
        const par = uaStr.toString().match(/\(([^)]+)\)/);
          if (par && par[1]) {
          const parts = par[1].split(';').map((s) => s.trim()).filter(Boolean);
          // prefer parts that look like device model (contain digits or known model words)
          for (const p of parts) {
            const low = p.toLowerCase();
            if (/android|linux|windows|cpu|arm|intel|mozilla|applewebkit/.test(low)) continue;
            // if contains model keywords or digits, return it
              if (/\b(moto|moto g|sm-|pixel|oneplus|redmi|mi |huawei|iphone|ipad|galaxy|note|infinix|itel|oppo|vivo|lenovo|dell|hp|xps|inspiron)\b/i.test(low) || /\d/.test(low)) {
                    const cand = p.split(/\s+build\//i)[0].trim();
                    if (isKish(cand)) continue;
                    return normalize(cand, v && v.parsed ? v.parsed : null);
            }
          }
          // as a fallback take the longest non-generic segment
              const candidate = parts.filter(p => !/android|linux|windows|cpu|arm|intel|mozilla|applewebkit/i.test(p)).sort((a,b)=>b.length-a.length)[0];
              if (candidate && candidate.length > 2) {
                const cand = candidate.split(/\s+build\//i)[0].trim();
                if (!isKish(cand)) return normalize(cand, v && v.parsed ? v.parsed : null);
              }
        }
      }
      // check brands provided by userAgentData
      if (v && v.uaData && Array.isArray(v.uaData.brands)) {
        for (const b of v.uaData.brands) {
          const brand = (b && (b.brand || b)) ? (b.brand || b).toString().toLowerCase() : '';
          if (!brand) continue;
          if (brand.includes('samsung')) return 'Samsung';
          if (brand.includes('google')) return 'Google';
          if (brand.includes('apple')) return 'Apple';
          if (brand.includes('dell')) return 'Dell';
          if (brand.includes('xiaomi') || brand.includes('mi')) return 'Xiaomi';
          if (brand.includes('huawei')) return 'Huawei';
        }
      }
      const src = (v && (v.ua || v.userAgent || v.userAgentString || '')) || '';
      const s = src.toString().toLowerCase();
      if (!s) {
        // fallback to platform string
        const pf = (v && v.platform) ? v.platform.toString().toLowerCase() : '';
        if (pf.includes('mac')) return 'Mac';
        if (pf.includes('win')) return 'Windows';
        if (pf.includes('android')) return 'Android';
        if (pf.includes('linux')) return 'Linux';
        return null;
      }
      // device model / brand heuristics
      if (/inspiron|xps/.test(s)) return 'Dell Inspiron';
      if (/dell/.test(s)) return 'Dell';
      if (/sm-|samsung|galaxy/.test(s)) return 'Samsung';
      if (/iphone|ipad/.test(s)) return 'Apple';
      if (/pixel/.test(s)) return 'Google Pixel';
      if (/oneplus/.test(s)) return 'OnePlus';
      if (/mi |redmi|xiaomi/.test(s)) return 'Xiaomi';
      if (/lenovo/.test(s)) return 'Lenovo';
      if (/hp|hewlett-packard/.test(s)) return 'HP';
      if (/asus/.test(s)) return 'Asus';
      if (/sony/.test(s)) return 'Sony';
      if (/huawei|honor/.test(s)) return 'Huawei';
      if (/macintosh|mac os/.test(s)) return 'Mac';
      if (/windows nt/.test(s)) return 'Windows';
      if (/android/.test(s)) return 'Android';
      if (/linux/.test(s)) return 'Linux';
      return null;
    } catch (e) {
      return null;
    }
  }

  useEffect(() => {
    const isMobile = window.innerWidth <= 640;
    const defaultWidth = isMobile ? 210 : 320;
    const rightAlignedX = Math.max(6, window.innerWidth - defaultWidth - 12);
    setPos({ x: rightAlignedX, y: 24 });
  }, []);
  useEffect(() => {
    let mounted = true;
    const url = `/api/visitors${rawMode ? '?raw=1' : ''}`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.resolve({ visitors: [] })))
      .then(async (data) => {
        const list = data.visitors || [];
        if (!mounted) return;
        setDbUnavailable(Boolean(data.dbUnavailable));
        setVisitors(list);
        setTotalRecent(Number(data.totalRecent || list.length || 0));
        setUniqueCount(Number(data.uniqueCount || list.length || 0));
        setTotalToday(Number(data.totalToday || 0));
        setUniqueToday(Number(data.uniqueToday || 0));
        setTotalLast24h(Number(data.totalLast24h || 0));
        setUniqueDevicesLast24h(Number(data.uniqueDevicesLast24h || 0));
        setBlockedToday(Number(data.blockedToday || 0));
        // Build group and brand lookups from server-provided aggregation when available
        try {
          const locations = data.countsByLocation || [];
          const lookup = {};
          const brandMap = {};
          for (const c of locations) {
            const postal = (c.postal || "")?.toString().toLowerCase();
            const locality = (c.locality || "")?.toString().toLowerCase();
            const city = (c.city || "")?.toString().toLowerCase();
            const region = (c.region || "")?.toString().toLowerCase();
            const country = (c.country || "")?.toString().toLowerCase();
            const key = `${postal}::${locality}::${city}::${region}::${country}`;
            lookup[key] = c.count || 0;
            // build brand summary string from server brands array
            if (Array.isArray(c.brands) && c.brands.length) {
              brandMap[key] = c.brands.map((b) => `${b.label} ${b.count}`).join(", ");
            } else {
              brandMap[key] = "";
            }
            // also expose a city-only fallback key (no postal/region)
            const cityKey = `::${locality}::${city}::${region}::${country}`;
            if (!lookup[cityKey]) lookup[cityKey] = lookup[key];
            if (!brandMap[cityKey]) brandMap[cityKey] = brandMap[key];
          }
          setGroupLookup(lookup);
          setBrandLookup(brandMap);
        } catch (e) {
          // ignore
        }
        try {
          await enrichLocalities(list);
        } catch (e) {
          // ignore enrichment errors
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [rawMode]);

  async function loadHistory(nextOffset = 0, nextLimit = historyLimit, filterOverrides = null) {
    setHistoryLoading(true);
    try {
      const activeFilters = filterOverrides || historyFilters;
      const params = new URLSearchParams();
      params.set("details", "1");
      params.set("detailsOffset", String(Math.max(0, Number(nextOffset) || 0)));
      params.set("detailsLimit", String(Math.max(1, Number(nextLimit) || 25)));
      if (activeFilters.country) params.set("country", activeFilters.country);
      if (activeFilters.device) params.set("device", activeFilters.device);
      if (activeFilters.q) params.set("q", activeFilters.q);

      const res = await fetch(`/api/visitors?${params.toString()}`);
      if (!res.ok) {
        setHistoryList([]);
        setHistoryTotal(0);
        setHistoryLoading(false);
        return;
      }
      const data = await res.json();
      const list = Array.isArray(data.details) ? data.details : [];
      const pagination = data.detailsPagination || {};
      setHistoryList(list);
      setHistoryTotal(Number(pagination.total || 0));
      setHistoryOffset(Number(pagination.offset || 0));
      setHistoryLimit(Number(pagination.limit || nextLimit || 25));
    } catch (e) {
      setHistoryList([]);
      setHistoryTotal(0);
    }
    setHistoryLoading(false);
  }

  useEffect(() => {
    const update = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const el = document.createElement("div");
    el.setAttribute("data-visitor-widget-root", "");
    document.body.appendChild(el);
    setPortalEl(el);
    return () => {
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, []);

  const onDragStart = (e) => {
    setDragging(true);
    const clientX = e.type === "touchstart" ? e.touches[0].clientX : e.clientX;
    const clientY = e.type === "touchstart" ? e.touches[0].clientY : e.clientY;
    dragOffset.current = {
      x: clientX - pos.x,
      y: clientY - pos.y,
    };
    document.body.style.userSelect = "none";
  };

  const onDrag = (e) => {
    if (!dragging) return;
    const clientX = e.type === "touchmove" ? e.touches[0].clientX : e.clientX;
    const clientY = e.type === "touchmove" ? e.touches[0].clientY : e.clientY;
    const maxWidgetWidth = (viewport.width > 0 && viewport.width <= 640) ? 210 : 320;
    // Constrain to viewport
    let newX = Math.max(6, Math.min(window.innerWidth - maxWidgetWidth - 6, clientX - dragOffset.current.x));
    let newY = Math.max(0, Math.min(window.innerHeight - 80, clientY - dragOffset.current.y));
    setPos({ x: newX, y: newY });
  };

  const onDragEnd = () => {
    setDragging(false);
    document.body.style.userSelect = "";
  };

  useEffect(() => {
    if (!dragging) return;
    const move = (e) => onDrag(e);
    const up = () => onDragEnd();
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    window.addEventListener("touchmove", move);
    window.addEventListener("touchend", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
    };
    // eslint-disable-next-line
  }, [dragging]);

  useEffect(() => {
    if (!viewport.width) return;
    const maxWidgetWidth = viewport.width <= 640 ? 210 : 320;
    setPos((prev) => ({
      ...prev,
      x: Math.max(6, Math.min(prev.x, viewport.width - maxWidgetWidth - 6)),
    }));
  }, [viewport.width]);

  function isPlusCodeAddress(addr) {
    if (typeof addr !== "string") return false;
    const s = addr.trim();
    if (!s) return false;
    return /^[A-Z0-9]{3,8}\+[A-Z0-9]{2,8}\b/.test(s.toUpperCase());
  }

  function stripPlusCodePrefix(addr) {
    if (typeof addr !== "string") return "";
    const s = addr.trim();
    if (!s) return "";
    if (!isPlusCodeAddress(s)) return s;
    const idx = s.indexOf(",");
    if (idx === -1) return s;
    return s.slice(idx + 1).trim();
  }

  function normalizePlacePart(value) {
    if (value == null) return "";
    try {
      return String(value).toLowerCase().replace(/\s+/g, " ").trim();
    } catch (e) {
      return "";
    }
  }

  function uniquePlaceParts(parts) {
    const out = [];
    const seen = new Set();
    for (const p of parts || []) {
      const s = p == null ? "" : String(p).trim();
      if (!s) continue;
      const key = normalizePlacePart(s);
      if (!key) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(s);
    }
    return out;
  }

  function prettyLocality(locality, visit) {
    if (typeof locality !== "string") return "";
    const parts = locality
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 0) return "";
    if (parts.length === 1) return parts[0];

    // If the locality string already includes city/region/country,
    // don't reorder it (otherwise we can swap city/state accidentally).
    const city = normalizePlacePart(visit?.city);
    const region = normalizePlacePart(visit?.region);
    const country = normalizePlacePart(visit?.country);
    const partNorms = parts.map((p) => normalizePlacePart(p));
    const hasBroadPlace =
      (city && partNorms.includes(city)) ||
      (region && partNorms.includes(region)) ||
      (country && partNorms.includes(country));
    if (hasBroadPlace) return parts.join(", ");

    // Example: "Sector B, Bargawan, LDA Colony" -> "LDA Colony, Bargawan (Sector B)"
    if (parts.length === 2) return `${parts[1]}, ${parts[0]}`;
    const narrowest = parts[0];
    const secondary = parts[parts.length - 2];
    const broadest = parts[parts.length - 1];
    return `${broadest}, ${secondary} (${narrowest})`;
  }

  function getLocationString(visit) {
    try {
      const postal = (visit.postal || "").toString();
      const lat = typeof visit.latitude === "number" ? visit.latitude : parseFloat(visit.latitude);
      const lon = typeof visit.longitude === "number" ? visit.longitude : parseFloat(visit.longitude);
      const latlon = Number.isFinite(lat) && Number.isFinite(lon) ? `${lat.toFixed(3)}:${lon.toFixed(3)}` : "";

      const rawFormatted = visit.formattedAddress ? String(visit.formattedAddress) : "";
      const formatted = stripPlusCodePrefix(rawFormatted);
      const formattedNorm = normalizePlacePart(formatted);
      const localityRaw = visit.locality || visit._locality || "";
      const locality = prettyLocality(localityRaw, visit) || localityRaw;

      const city = visit.city ? String(visit.city).trim() : "";
      const region = visit.region ? String(visit.region).trim() : "";
      const country = visit.country ? String(visit.country).trim() : "";
      const localityNorm = normalizePlacePart(locality);
      const cityNorm = normalizePlacePart(city);
      const regionNorm = normalizePlacePart(region);
      const countryNorm = normalizePlacePart(country);

      const geoSource = visit?.meta && typeof visit.meta === "object" ? normalizePlacePart(visit.meta.geoSource) : "";
      const hasBrowserGeo = geoSource === "browser" && Number.isFinite(lat) && Number.isFinite(lon);
      const localityLooksDetailed = typeof locality === "string" && (locality.includes("(") || locality.split(",").filter(Boolean).length >= 3);

      const formattedContains = (valueNorm) => {
        if (!formattedNorm || !valueNorm) return false;
        return formattedNorm.includes(valueNorm);
      };

      // Prefer fine-grained locality, then city, else postal or lat/lon
      const parts = [];

      const localityIsJunk =
        (localityNorm && regionNorm && localityNorm === regionNorm) ||
        (localityNorm && countryNorm && localityNorm === countryNorm);

      if (locality && !localityIsJunk) {
        // Match /19-style ordering: locality, city, region, postal, country
        parts.push(locality);
        if (city) {
          const cityAlreadyInLocality = cityNorm && localityNorm && (cityNorm === localityNorm || localityNorm.includes(cityNorm));
          if (!hasBrowserGeo || !localityLooksDetailed) {
            if (!cityAlreadyInLocality) parts.push(city);
          } else {
            // With browser GPS + detailed locality, only include city if it matches formattedAddress (Google).
            const cityTrusted = cityAlreadyInLocality || formattedContains(cityNorm);
            if (cityTrusted && !cityAlreadyInLocality) parts.push(city);
            if (cityTrusted && cityAlreadyInLocality) {
              // no-op (already covered by locality), keep output short
            }
          }
        }
      } else if (city) {
        parts.push(city);
      } else if (formatted) {
        parts.push(formatted);
      } else if (postal) {
        parts.push(postal);
      } else if (latlon) {
        parts.push(latlon);
      }

      if (region) {
        if (hasBrowserGeo && localityLooksDetailed) {
          // Only include state/region if it matches formattedAddress (Google)
          const regionTrusted = formattedContains(regionNorm) || (regionNorm && localityNorm && localityNorm.includes(regionNorm));
          if (regionTrusted) parts.push(region);
        } else {
        const regionAlreadyShown =
          (regionNorm && localityNorm && localityNorm.includes(regionNorm)) ||
          (regionNorm && cityNorm && cityNorm.includes(regionNorm)) ||
          (regionNorm && countryNorm && regionNorm === countryNorm);
        if (!regionAlreadyShown) parts.push(region);
        }
      }

      if (postal && (!hasBrowserGeo || !localityLooksDetailed)) {
        const postalAlreadyShown = parts.some((p) => String(p).includes(postal));
        if (!postalAlreadyShown) parts.push(postal);
      }

      if (country && (!hasBrowserGeo || !localityLooksDetailed)) {
        const countryAlreadyShown =
          (countryNorm && localityNorm && localityNorm.includes(countryNorm)) ||
          (countryNorm && cityNorm && cityNorm.includes(countryNorm)) ||
          (countryNorm && regionNorm && regionNorm.includes(countryNorm));
        if (!countryAlreadyShown) parts.push(country);
      }

      return uniquePlaceParts(parts).join(", ") || "Unknown Region";
    } catch (e) {
      return "Unknown Region";
    }
  }

  function getSecondaryLocationString(visit) {
    try {
      const postal = (visit.postal || "").toString();
      const locality = visit._locality || "";
      const region = visit.region || "";
      const country = visit.country || "";
      const parts = [];
      // If we showed a place name as primary, show city (with postal) as secondary when different
      if (locality && visit.city && locality !== visit.city) {
        parts.push(postal ? `${visit.city} (${postal})` : visit.city);
      } else if (postal) {
        parts.push(postal);
      }
      if (region) parts.push(region);
      if (country) parts.push(country);
      return parts.filter(Boolean).join(", ") || "Unknown Region";
    } catch (e) {
      return "Unknown Region";
    }
  }

  async function fetchLocality(postal, countryCode, cityGuess) {
    if (!ENABLE_POSTAL_LOCALITY_LOOKUP) return "";
    if (!postal) return "";
    try {
      const key = `visitor_postal_locality:${countryCode || ""}:${postal}`;
      const cached = sessionStorage.getItem(key);
      if (cached) return cached;
      const cc = (countryCode || "").toLowerCase();
      const url = `https://api.zippopotam.us/${cc}/${encodeURIComponent(postal)}`;
      const res = await fetch(url);
      if (!res.ok) {
        sessionStorage.setItem(key, "");
        return "";
      }
      const json = await res.json();
      const places = Array.isArray(json.places) ? json.places.map((p) => p['place name'] || p['place'] || "").filter(Boolean) : [];
      let place = "";
      if (places.length === 1) place = places[0];
      else if (places.length > 1) {
        // Prefer a place name that's different from the city guess.
        // Filter out short/initial-like names (e.g. "H E School", "U I C Mills")
        const diff = (cityGuess || "").toLowerCase();
        const nonCity = places.filter((p) => p.toLowerCase() !== diff);
        const plausible = nonCity.filter((p) => !/\b[A-Za-z]\b/.test(p));
        const candidates = plausible.length ? plausible : nonCity.length ? nonCity : places;
        // pick the most specific (longest) from candidates
        place = candidates.sort((a, b) => b.length - a.length)[0];
      }
      sessionStorage.setItem(key, place);
      return place || "";
    } catch (e) {
      return "";
    }
  }

  async function enrichLocalities(list) {
    if (!Array.isArray(list) || list.length === 0) return;
    const combos = new Map();
    list.forEach((v) => {
      const postal = (v.postal || "").toString();
      // normalize country code: prefer two-letter code, else try a small name->code map
      const rawCc = (v.countryCode || "").toString();
      const countryName = (v.country || "").toString();
      const smallMap = {
        india: "in",
        "united states": "us",
        usa: "us",
        us: "us",
        "united kingdom": "gb",
        uk: "gb",
        canada: "ca",
        australia: "au",
        germany: "de",
        france: "fr",
        spain: "es",
      };
      let cc = rawCc.toLowerCase();
      if (!cc && countryName) {
        const key = countryName.toLowerCase();
        if (smallMap[key]) cc = smallMap[key];
        else if (countryName.length === 2) cc = countryName.toLowerCase();
      }
      // include city so fetchLocality can prefer a place name different from the city
      if (postal && cc) {
        combos.set(`${cc}::${postal}`, { postal, cc, city: v.city || "" });
      }
    });
    if (combos.size === 0) return;
    const promises = Array.from(combos.values()).map(({ postal, cc, city }) => fetchLocality(postal, cc, city).then((loc) => ({ postal, cc, loc })));
    const results = await Promise.all(promises);
    const map = new Map(results.map((r) => [`${r.cc}::${r.postal}`, r.loc]));
    if (isMountedRef.current) {
      setVisitors((prev) => prev.map((v) => {
        const key = `${v.countryCode || ""}::${(v.postal || "").toString()}`;
        const found = map.has(key) ? map.get(key) : "";
        if (found) {
          // always prefer explicit place name from postal lookup when available
          return { ...v, _locality: found };
        }
        return v;
      }));
    }
  }

  if (hidden) return null;

  const list = visitors.length
    ? visitors
    : [{ _id: "placeholder", country: "— No visitors yet —", city: "Check back soon", region: "", createdAt: null, countryCode: "" }];

  // groupLookup populated from raw recent visitors via separate fetch

  // Calculate reduced top and maxHeight
  const isMobileViewport = viewport.width > 0 && viewport.width <= 640;
  const widgetWidth = isMobileViewport ? "min(210px, calc(62vw - 10px))" : "min(320px, calc(95vw - 24px))";
  const clampedLeft = viewport.width
    ? Math.max(6, Math.min(pos.x, viewport.width - (isMobileViewport ? 210 : 320) - 6))
    : pos.x;
  const shiftedLeft = Math.max(6, clampedLeft - (viewport.width ? viewport.width * 0.10 : 0));
  const reducedTop = pos.y + (viewport.height ? viewport.height * 0.10 : 0);
  const reducedMaxHeight = viewport.height ? viewport.height * 0.68 - 38 : undefined;

  if (isCollapsed) {
    const collapsedContent = (
      <button
        type="button"
        onClick={() => setIsCollapsed(false)}
        aria-label="Show fellow visitors"
        style={{
          position: "fixed",
          right: 12,
          top: reducedTop,
          border: "1px solid #cbd5e1",
          background: "#0f172a",
          color: "#ffffff",
          borderRadius: "999px",
          padding: "8px 12px",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          zIndex: 2000,
          boxShadow: "0 10px 24px rgba(15, 23, 42, 0.25)",
        }}
      >
        Fellow Visitors
      </button>
    );
    if (portalEl) return createPortal(collapsedContent, portalEl);
    return collapsedContent;
  }

  const expandedContent = (
    <aside
      style={{
        position: "fixed",
        right: 12,
        top: reducedTop,
        width: widgetWidth,
        maxHeight: reducedMaxHeight,
        overflowY: "auto",
        padding: "14px 14px 12px",
        borderRadius: 14,
        background: "#ffffff",
        border: "1px solid #dde6f2",
        boxShadow: "0 12px 30px rgba(18, 37, 63, 0.18)",
        zIndex: 2000,
        cursor: dragging ? "grabbing" : "grab",
        userSelect: dragging ? "none" : "auto",
      }}
      onMouseDown={onDragStart}
      onTouchStart={onDragStart}
      aria-label="Drag visitor widget"
    >
      <button
        onClick={() => setIsCollapsed(true)}
        aria-label="Hide visitor widget"
        style={{
          position: "absolute",
          top: 8,
          right: 10,
          border: "1px solid #cbd5e1",
          background: "#0f172a",
          color: "#ffffff",
          borderRadius: 999,
          padding: "4px 9px",
          fontSize: 11,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        Hide
      </button>
      <h4 style={{ margin: "0 0 6px", color: "#0c3c7a", fontSize: 15 }}>Recent visitors ({secondsLeft}s)</h4>
      {dbUnavailable && (
        <div style={{ fontSize: 11, color: "#7b3f00", marginBottom: 8, lineHeight: 1.4 }}>
          Visitor DB is temporarily unavailable.
        </div>
      )}
      <div style={{ fontSize: 11, color: '#425871', marginBottom: 10, lineHeight: 1.45, background: '#f4f8fd', border: '1px solid #dbe6f4', borderRadius: 10, padding: '8px 9px' }}>
        {totalRecent} total • {uniqueCount} shown • Last 24h: {totalLast24h} total, {uniqueDevicesLast24h} devices • Blocked today: {blockedToday}
      </div>
      {/* groupLookup populated from raw recent visitors via separate fetch */}

      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {list.map((visit) => (
          <li key={visit._id} style={{ display: "flex", gap: 8, marginBottom: 8, background: '#f9fbff', border: '1px solid #e3ebf7', borderRadius: 10, padding: '7px 8px' }}>
            {visit.countryCode ? (
              <img
                src={`https://flagcdn.com/48x36/${visit.countryCode.toLowerCase()}.png`}
                width={20}
                height={15}
                alt={visit.country || "Flag"}
                style={{ borderRadius: 4, boxShadow: "0 0 4px rgba(0,0,0,0.2)" }}
              />
            ) : (
              <div style={{ width: 20, height: 15, borderRadius: 4, background: "#e0e6ef" }} />
            )}
            <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 11.5, lineHeight: 1.35, color: '#17324f' }}>{(() => {
                        const primary = getLocationString(visit);
                        const key = `${(visit.postal||"").toString().toLowerCase()}::${((visit.locality||visit._locality)||"").toString().toLowerCase()}::${(visit.city||"").toString().toLowerCase()}::${(visit.region||"").toString().toLowerCase()}::${(visit.country||"").toString().toLowerCase()}`;
                        // Prefer server-calculated locationCount (covers full DB); fall back to groupLookup built from recent raw data
                        const count = typeof visit.locationCount === 'number' ? visit.locationCount : (groupLookup[key] || 0);
                        const brandsRaw = brandLookup[key] || {};
                        let brandEntries = "";
                        if (typeof brandsRaw === 'string') {
                          brandEntries = brandsRaw;
                        } else {
                          const entries = Object.entries(brandsRaw || {}).sort((a, b) => b[1] - a[1]);
                          brandEntries = entries.filter(([k]) => k && String(k).trim()).slice(0, 3).map(([k, v]) => `${k} ${v}`).join(", ");
                        }
                        let label = primary;
                        if (count) label += ` - ${count}`;
                        if (brandEntries) {
                          label += ` — ${brandEntries}`;
                        } else if (count) {
                          // no specific brands found; show Other with count
                          label += ` — Other ${count}`;
                        }
                        return label;
                      })()}</div>
                      <div style={{ fontSize: 10, color: "#7e8ea3", marginTop: 4 }}>
                        {formatUTC(visit.createdAt)} • {formatAgo(visit.createdAt)}
                      </div>
            </div>
          </li>
        ))}
      </ul>
      {allowRaw && (
        <>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <button
              onClick={() => {
                const next = !showHistory;
                setShowHistory(next);
                if (next && historyList.length === 0) loadHistory(0, historyLimit);
              }}
              style={{
                border: '1px solid #ccd3dd',
                borderRadius: 8,
                padding: '6px 8px',
                background: showHistory ? '#eef6ff' : '#fff',
                color: '#41506a',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              {showHistory ? (historyLoading ? 'Loading...' : 'Hide history') : 'View history'}
            </button>
          </div>
          {showHistory && (
            <div style={{ marginTop: 8, maxHeight: 260, overflow: 'auto', border: '1px solid #eef2f7', padding: 8, borderRadius: 8, background: '#ffffff' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 6, marginBottom: 8 }}>
                <input
                  value={historyFilters.country}
                  onChange={(e) => setHistoryFilters((prev) => ({ ...prev, country: e.target.value }))}
                  placeholder="Country"
                  style={{ border: '1px solid #d9e1ec', borderRadius: 6, padding: '5px 6px', fontSize: 11 }}
                />
                <input
                  value={historyFilters.device}
                  onChange={(e) => setHistoryFilters((prev) => ({ ...prev, device: e.target.value }))}
                  placeholder="Device"
                  style={{ border: '1px solid #d9e1ec', borderRadius: 6, padding: '5px 6px', fontSize: 11 }}
                />
                <input
                  value={historyFilters.q}
                  onChange={(e) => setHistoryFilters((prev) => ({ ...prev, q: e.target.value }))}
                  placeholder="Search"
                  style={{ border: '1px solid #d9e1ec', borderRadius: 6, padding: '5px 6px', fontSize: 11 }}
                />
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    onClick={() => loadHistory(0, historyLimit)}
                    style={{ border: '1px solid #ccd3dd', borderRadius: 6, padding: '5px 7px', background: '#eef6ff', color: '#28425f', cursor: 'pointer', fontSize: 11 }}
                  >
                    Apply
                  </button>
                  <button
                    onClick={() => {
                      const cleared = { country: "", device: "", q: "" };
                      setHistoryFilters(cleared);
                      loadHistory(0, historyLimit, cleared);
                    }}
                    style={{ border: '1px solid #ccd3dd', borderRadius: 6, padding: '5px 7px', background: '#fff', color: '#41506a', cursor: 'pointer', fontSize: 11 }}
                  >
                    Reset
                  </button>
                </div>
                <div style={{ fontSize: 10, color: '#75859a' }}>
                  {historyTotal} matching visitors
                </div>
              </div>
              {historyLoading ? (
                <div style={{ fontSize: 12, color: '#6b7a8c' }}>Loading history…</div>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {historyList.map((h, idx) => (
                    <li key={h._id ? `${h._id}` : `h-${idx}`} style={{ padding: '6px 0', borderBottom: '1px solid #f1f4f8', fontSize: 12 }}>
                      <div style={{ fontWeight: 600 }}>
                        {[
                          h?.location?.locality,
                          h?.location?.city,
                          h?.location?.region,
                          h?.location?.country,
                        ].filter(Boolean).join(', ') || 'Unknown Region'}
                        {h.createdAt ? ` — ${formatUTC(h.createdAt)}` : ''}
                      </div>
                      <div style={{ color: '#7b8899', fontSize: 11, marginTop: 4 }}>
                        {(h?.device?.label || 'Other')} • {(h?.browser?.name || 'Unknown Browser')}{h?.browser?.version ? ` ${h.browser.version}` : ''}
                      </div>
                      <div style={{ color: '#8a95a8', fontSize: 10, marginTop: 3 }}>
                        {(h?.network?.ipMasked || 'ip hidden')} • {(h?.network?.timezone || 'timezone unknown')}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <button
                  onClick={() => loadHistory(Math.max(0, historyOffset - historyLimit), historyLimit)}
                  disabled={historyOffset <= 0 || historyLoading}
                  style={{ border: '1px solid #ccd3dd', borderRadius: 6, padding: '5px 7px', background: '#fff', color: '#41506a', cursor: historyOffset <= 0 || historyLoading ? 'not-allowed' : 'pointer', fontSize: 11, opacity: historyOffset <= 0 || historyLoading ? 0.5 : 1 }}
                >
                  Prev
                </button>
                <div style={{ fontSize: 10, color: '#75859a', alignSelf: 'center' }}>
                  {Math.min(historyOffset + 1, historyTotal)}-{Math.min(historyOffset + historyLimit, historyTotal)} / {historyTotal}
                </div>
                <button
                  onClick={() => loadHistory(historyOffset + historyLimit, historyLimit)}
                  disabled={historyOffset + historyLimit >= historyTotal || historyLoading}
                  style={{ border: '1px solid #ccd3dd', borderRadius: 6, padding: '5px 7px', background: '#fff', color: '#41506a', cursor: historyOffset + historyLimit >= historyTotal || historyLoading ? 'not-allowed' : 'pointer', fontSize: 11, opacity: historyOffset + historyLimit >= historyTotal || historyLoading ? 0.5 : 1 }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <button
              onClick={() => setRawMode((s) => !s)}
              style={{
                border: '1px solid #ccd3dd',
                borderRadius: 8,
                padding: '6px 8px',
                background: rawMode ? '#eef6ff' : '#fff',
                color: '#41506a',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              {rawMode ? 'Raw: ON' : 'Raw: OFF'}
            </button>
            <button
              onClick={() => setShowRaw((s) => !s)}
              style={{
                border: '1px solid #ccd3dd',
                borderRadius: 8,
                padding: '6px 8px',
                background: '#fff',
                color: '#41506a',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              {showRaw ? 'Hide raw' : 'Show raw'}
            </button>
          </div>
          {showRaw && (
            <pre style={{ marginTop: 8, maxHeight: 200, overflow: 'auto', background: '#f6f8fa', padding: 8, borderRadius: 6 }}>
              {JSON.stringify(list.slice(0, 6), null, 2)}
            </pre>
          )}
        </>
      )}
    </aside>
  );

  if (portalEl) return createPortal(expandedContent, portalEl);
  return expandedContent;
}