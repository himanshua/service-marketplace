"use client";

import "../globals.css";
import "../profile/profile.css";
import "leaflet/dist/leaflet.css";
import UniversalShareBar from "../components/UniversalShareBar";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { shareItems } from "../share/data";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const WHATSAPP_NUMBER = "919336254564";
const DISPLAY_PHONE = "+91 9336254564";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;
const SMS_E164 = "+919336254564";
const SMS_LINK = `sms:${SMS_E164}`;

const NOMINATIM_ACCEPT_LANGUAGE = "en";
const NOMINATIM_CACHE_LIMIT = 60;
const nominatimSearchCache = new Map();

function stripHtml(input) {
  return String(input || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ROUTE_THUMB_HEIGHT = 220;

const ROUTE_YOUTUBE_EMBEDS = {
  naimisharanya: "",
  ayodhya: "",
  varanasi: "",
  prayagraj: "",
  chitrakoot: "",
  vindhyachal: "",
};

const LUCKNOW_QUICK_PICKS = [
  "Lucknow Airport (Amausi / LKO)",
  "Charbagh Railway Station, Lucknow",
  "Hazratganj, Lucknow",
  "Gomti Nagar, Lucknow",
  "Indira Nagar, Lucknow",
  "Alambagh, Lucknow",
];

const UP_QUICK_PICKS = [
  "Ayodhya, Uttar Pradesh",
  "Varanasi, Uttar Pradesh",
  "Kanpur, Uttar Pradesh",
  "Prayagraj, Uttar Pradesh",
  "Gorakhpur, Uttar Pradesh",
  "Agra (Taj Mahal), Uttar Pradesh",
  "Mathura, Uttar Pradesh",
  "Vrindavan, Uttar Pradesh",
  "Delhi NCR",
];

function openMapsHref(locationText) {
  const value = String(locationText || "").trim();
  if (!value) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(value)}`;
}

function formatAge(ageMs) {
  if (!Number.isFinite(ageMs)) return "";
  const seconds = Math.floor(ageMs / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(meters) {
  if (!Number.isFinite(meters)) return "";
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = meters / 1000;
  return `${km.toFixed(km < 10 ? 2 : 1)} km`;
}

function formatEtaFromDistance(meters, speedKmh) {
  const distM = Number(meters);
  const sp = Number(speedKmh);
  if (!Number.isFinite(distM) || !Number.isFinite(sp) || sp <= 0) return "";
  const mps = (sp * 1000) / 3600;
  const seconds = distM / mps;
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  return `${hours.toFixed(hours < 3 ? 1 : 0)} h`;
}

function osmEmbedSrc(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return "";

  const delta = 0.01; // ~1km-ish depending on latitude
  const left = longitude - delta;
  const right = longitude + delta;
  const top = latitude + delta;
  const bottom = latitude - delta;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
    `${left},${bottom},${right},${top}`
  )}&layer=mapnik&marker=${encodeURIComponent(`${latitude},${longitude}`)}`;
}

function createCarIcon(L) {
  const svg = `
    <svg width="34" height="34" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#0d47a1" />
          <stop offset="1" stop-color="#1976d2" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="white" stroke="#0d47a1" stroke-width="4" />
      <path d="M18 37c0-6 2-12 5-16 2-3 5-4 9-4h0c4 0 7 1 9 4 3 4 5 10 5 16v6H18v-6z" fill="url(#g)"/>
      <rect x="22" y="26" width="20" height="8" rx="2" fill="#e3f2fd" opacity="0.95"/>
      <circle cx="24" cy="44" r="5" fill="#111827" />
      <circle cx="40" cy="44" r="5" fill="#111827" />
      <rect x="16" y="36" width="32" height="6" rx="3" fill="#0b2a52" opacity="0.9"/>
    </svg>
  `.trim();

  return L.divIcon({
    className: "cab-car-icon",
    html: svg,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

async function nominatimSearch(query, signal) {
  const q = String(query || "").trim();
  if (!q || q.length < 3) return [];

  const cacheKey = q.toLowerCase();
  const cached = nominatimSearchCache.get(cacheKey);
  if (cached) return cached;

  // Smaller payload + English results for international readability.
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=${encodeURIComponent(
    NOMINATIM_ACCEPT_LANGUAGE
  )}&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    signal,
    headers: {
      "Accept-Language": NOMINATIM_ACCEPT_LANGUAGE,
    },
  });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data)) return [];

  const items = data
    .map((item) => ({
      placeId: String(item.place_id || ""),
      displayName: String(item.display_name || "").trim(),
    }))
    .filter((x) => x.displayName);

  nominatimSearchCache.set(cacheKey, items);
  if (nominatimSearchCache.size > NOMINATIM_CACHE_LIMIT) {
    const firstKey = nominatimSearchCache.keys().next().value;
    if (firstKey) nominatimSearchCache.delete(firstKey);
  }

  return items;
}

async function nominatimReverse(lat, lon, signal) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=${encodeURIComponent(
    NOMINATIM_ACCEPT_LANGUAGE
  )}&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;
  const res = await fetch(url, {
    signal,
    headers: {
      "Accept-Language": NOMINATIM_ACCEPT_LANGUAGE,
    },
  });
  if (!res.ok) return "";
  const data = await res.json();
  return String(data?.display_name || "").trim();
}

function formatCabLocationLine(place) {
  if (!place) return "";
  const raw = [place.locality, place.city, place.state, place.postcode, place.country]
    .map((x) => String(x || "").trim())
    .filter(Boolean);

  // Remove duplicates like "Lucknow, Lucknow" (case-insensitive) while preserving order.
  const parts = [];
  const seen = new Set();
  for (const p of raw) {
    const key = p.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(p);
  }

  if (parts.length) return parts.join(", ");

  const display = String(place.displayName || "").trim();
  // If geocoder returns a plus-code prefix (e.g. "QWX3+548, ..."), strip it.
  if (/^[A-Z0-9]{3,8}\+[A-Z0-9]{2,8}\b/i.test(display)) {
    const idx = display.indexOf(",");
    return idx === -1 ? display : display.slice(idx + 1).trim();
  }
  return display;
}

function LocationInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  required,
  quickPicks = [],
  showUseMyLocation,
}) {
  const [query, setQuery] = useState(String(value || ""));
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [mapOpen, setMapOpen] = useState(false);

  useEffect(() => {
    setQuery(String(value || ""));
  }, [value]);

  useEffect(() => {
    const q = String(query || "").trim();
    setGeoError("");
    if (!open) return;
    if (q.length < 3) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      nominatimSearch(q, controller.signal)
        .then((items) => setSuggestions(items))
        .catch(() => setSuggestions([]))
        .finally(() => setLoading(false));
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const mapsHref = useMemo(() => openMapsHref(query), [query]);

  const choose = (text) => {
    const next = String(text || "").trim();
    setQuery(next);
    onChange(next);
    setOpen(false);
  };

  const handleUseMyLocation = async () => {
    setGeoError("");
    if (!navigator?.geolocation) {
      setGeoError("Location is not supported on this device/browser.");
      return;
    }
    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos?.coords?.latitude;
          const lon = pos?.coords?.longitude;
          if (typeof lat !== "number" || typeof lon !== "number") throw new Error("Missing coordinates");
          const controller = new AbortController();
          const labelFromReverse = await nominatimReverse(lat, lon, controller.signal).catch(() => "");
          choose(labelFromReverse || `Current location (${lat.toFixed(5)}, ${lon.toFixed(5)})`);
        } catch {
          setGeoError("Could not detect your location.");
        } finally {
          setLoading(false);
        }
      },
      () => {
        setGeoError("Permission denied for location.");
        setLoading(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const handlePickFromMap = async (lat, lon) => {
    setGeoError("");
    setLoading(true);
    try {
      const controller = new AbortController();
      const labelFromReverse = await nominatimReverse(lat, lon, controller.signal).catch(() => "");
      choose(labelFromReverse || `Pinned location (${lat.toFixed(5)}, ${lon.toFixed(5)})`);
    } catch {
      setGeoError("Could not pick location from map.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <label htmlFor={id} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
        <span>
          {label}
          {required ? "*" : ""}
        </span>
        <span style={{ display: "flex", gap: 10, alignItems: "center", fontWeight: 700 }}>
          <button
            type="button"
            onClick={() => setMapOpen((v) => !v)}
            style={{
              padding: "4px 8px",
              borderRadius: 999,
              border: "1px solid #d1d9de",
              background: "#fff",
              cursor: "pointer",
              color: "#0d47a1",
            }}
          >
            {mapOpen ? "Hide map" : "Pick on map"}
          </button>
          {showUseMyLocation ? (
            <button
              type="button"
              onClick={handleUseMyLocation}
              style={{
                padding: "4px 8px",
                borderRadius: 999,
                border: "1px solid #d1d9de",
                background: "#fff",
                cursor: "pointer",
                color: "#0d47a1",
              }}
            >
              Use my location
            </button>
          ) : null}
          {mapsHref ? (
            <a href={mapsHref} target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Open in Maps
            </a>
          ) : (
            <span style={{ color: "#9aa7b2" }}>Open in Maps</span>
          )}
        </span>
      </label>

      <div style={{ position: "relative" }}>
        <input
          id={id}
          value={query}
          onChange={(e) => {
            const next = e?.target?.value ?? "";
            setQuery(next);
            onChange(next);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={placeholder}
          autoComplete="off"
          style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
        />

        {open && (loading || suggestions.length > 0) ? (
          <div
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              background: "#fff",
              border: "1px solid #d1d9de",
              borderRadius: 12,
              marginTop: 8,
              boxShadow: "0 10px 22px rgba(0,0,0,0.12)",
              zIndex: 50,
              overflow: "hidden",
            }}
          >
            {loading ? <div style={{ padding: 10, color: "#4a6071" }}>Searching…</div> : null}
            {suggestions.map((s) => (
              <div
                key={s.placeId + s.displayName}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(s.displayName);
                }}
                style={{
                  padding: "10px 12px",
                  cursor: "pointer",
                  borderTop: "1px solid #eef2f6",
                  color: "#1f2a44",
                  lineHeight: 1.4,
                }}
              >
                {s.displayName}
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {mapOpen ? (
        <InlineLeafletPicker
          onPick={handlePickFromMap}
          onError={(msg) => setGeoError(msg)}
        />
      ) : null}

      {quickPicks?.length ? (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          {quickPicks.map((pick) => (
            <button
              key={pick}
              type="button"
              onClick={() => choose(pick)}
              style={{
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid #d1d9de",
                background: "#fff",
                cursor: "pointer",
                fontWeight: 800,
                color: "#1f2a44",
              }}
            >
              {pick}
            </button>
          ))}
        </div>
      ) : null}

      {geoError ? <div style={{ marginTop: 6, fontSize: 12, color: "crimson" }}>{geoError}</div> : null}
    </div>
  );
}

function InlineLeafletPicker({ onPick, onError }) {
  const mapId = useMemo(() => `leaflet-${Math.random().toString(16).slice(2)}`, []);

  useEffect(() => {
    let map;
    let layer;
    let clickHandler;
    let canceled = false;

    const init = async () => {
      try {
        const leafletModule = await import("leaflet");
        const L = leafletModule?.default || leafletModule;
        if (canceled) return;

        const container = document.getElementById(mapId);
        if (!container) return;

        // Default view: Lucknow (fallback if geolocation is denied/unavailable)
        const fallbackCenter = [26.8467, 80.9462];
        const fallbackZoom = 11;

        map = L.map(container, {
          zoomControl: true,
          attributionControl: true,
        }).setView(fallbackCenter, fallbackZoom);

        layer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap",
        });
        layer.addTo(map);

        const marker = L.circleMarker(fallbackCenter, {
          radius: 8,
          color: "#1976d2",
          weight: 3,
          fillOpacity: 0.2,
        }).addTo(map);

        // If available/allowed, center the map on user's current location when opened.
        try {
          if (navigator?.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                const lat = pos?.coords?.latitude;
                const lon = pos?.coords?.longitude;
                if (typeof lat !== "number" || typeof lon !== "number") return;
                marker.setLatLng([lat, lon]);
                map.setView([lat, lon], 14);
                try {
                  map.invalidateSize?.();
                } catch {
                  // ignore
                }
              },
              () => {
                // Ignore (permission denied/timeouts) and keep fallback
              },
              { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
            );
          }
        } catch {
          // ignore
        }

        clickHandler = (e) => {
          const lat = e?.latlng?.lat;
          const lon = e?.latlng?.lng;
          if (typeof lat !== "number" || typeof lon !== "number") return;
          marker.setLatLng([lat, lon]);
          onPick?.(lat, lon);
        };

        map.on("click", clickHandler);

        // If it rendered while hidden or layout was shifting, invalidate once.
        setTimeout(() => {
          try {
            map?.invalidateSize?.();
          } catch {
            // ignore
          }
        }, 0);
      } catch {
        onError?.("Map failed to load. Please use typing/autocomplete instead.");
      }
    };

    init();

    return () => {
      canceled = true;
      try {
        if (map && clickHandler) map.off("click", clickHandler);
        if (layer && map) map.removeLayer(layer);
        if (map) map.remove();
      } catch {
        // ignore cleanup errors
      }
    };
  }, [mapId, onPick, onError]);

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ fontSize: 12, color: "#4a6071", marginBottom: 6 }}>Click on the map to pick a location (it will fill this field).</div>
      <div id={mapId} style={{ height: 240, width: "100%", borderRadius: 12, border: "1px solid #d1d9de", overflow: "hidden" }} />
    </div>
  );
}

function normalizeDateInput(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";

  // Accept: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  // Accept: DD/MM/YYYY or DD-MM-YYYY -> normalize to YYYY-MM-DD
  const m = value.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) {
    const day = m[1].padStart(2, "0");
    const month = m[2].padStart(2, "0");
    const year = m[3];
    return `${year}-${month}-${day}`;
  }

  return value;
}

function toLocalISODate(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function DateField({ id, label, value, onChange, required, min, max, presets = [], compact }) {
  const normalizedValue = useMemo(() => {
    const v = normalizeDateInput(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
  }, [value]);

  const sizeStyle = compact
    ? { padding: 8, borderRadius: 8 }
    : { padding: 10, borderRadius: 10 };

  return (
    <div>
      {label ? (
        <label htmlFor={id} style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
          {label}
          {required ? "*" : ""}
        </label>
      ) : null}

      <input
        id={id}
        type="date"
        value={normalizedValue}
        min={min || undefined}
        max={max || undefined}
        onChange={(e) => {
          const next = normalizeDateInput(e?.target?.value);
          onChange(next);
        }}
        onBlur={(e) => {
          const next = normalizeDateInput(e?.target?.value);
          if (next !== value) onChange(next);
        }}
        style={{ width: "100%", border: "1px solid #d1d9de", ...sizeStyle }}
      />

      {presets?.length ? (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange(p.value)}
              style={{
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid #d1d9de",
                background: "#fff",
                cursor: "pointer",
                fontWeight: 800,
                color: "#1f2a44",
              }}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange("")}
            style={{
              padding: "6px 10px",
              borderRadius: 999,
              border: "1px solid #d1d9de",
              background: "#fff",
              cursor: "pointer",
              fontWeight: 800,
              color: "#4a6071",
            }}
          >
            Clear
          </button>
        </div>
      ) : null}
    </div>
  );
}

function toLocalHHMM(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function addMinutes(date, minutes) {
  const d = date instanceof Date ? new Date(date.getTime()) : new Date(date);
  if (Number.isNaN(d.getTime())) return new Date();
  d.setMinutes(d.getMinutes() + Number(minutes || 0));
  return d;
}

function roundMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

function formatUsdLine(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "$ 0.00 USD";
  return `$ ${n.toFixed(2)} USD`;
}

function TimeField({ id, label, value, onChange, required, presets = [], compact }) {
  const sizeStyle = compact
    ? { padding: 8, borderRadius: 8 }
    : { padding: 10, borderRadius: 10 };

  return (
    <div>
      {label ? (
        <label htmlFor={id} style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
          {label}
          {required ? "*" : ""}
        </label>
      ) : null}

      <input
        id={id}
        type="time"
        value={String(value || "")}
        onChange={(e) => onChange(e?.target?.value ?? "")}
        style={{ width: "100%", border: "1px solid #d1d9de", boxSizing: "border-box", height: compact ? 40 : 42, ...sizeStyle }}
      />

      {presets?.length ? (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange(p.value)}
              style={{
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid #d1d9de",
                background: "#fff",
                cursor: "pointer",
                fontWeight: 800,
                color: "#1f2a44",
              }}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange("")}
            style={{
              padding: "6px 10px",
              borderRadius: 999,
              border: "1px solid #d1d9de",
              background: "#fff",
              cursor: "pointer",
              fontWeight: 800,
              color: "#4a6071",
            }}
          >
            Clear
          </button>
        </div>
      ) : null}
    </div>
  );
}

function isSupportedDateInput(raw) {
  const value = String(raw || "").trim();
  if (!value) return true;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return true;
  if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}$/.test(value)) return true;
  return false;
}

function buildWhatsappBookingText(form) {
  const lines = [
    "Hi Himanshu, I want to book a private car in Lucknow.",
    form?.tripType ? `Trip: ${form.tripType}` : null,
    form?.vehicle ? `Vehicle: ${form.vehicle}` : null,
    form?.pickup ? `Pickup: ${form.pickup}` : null,
    form?.drop ? `Drop: ${form.drop}` : null,
    form?.date ? `Date: ${form.date}` : null,
    form?.time ? `Time: ${form.time}` : null,
    form?.passengers ? `Passengers: ${form.passengers}` : null,
    form?.name ? `Name: ${form.name}` : null,
    form?.phone ? `My WhatsApp/Mobile: ${form.phone}` : null,
    form?.message ? `Notes: ${form.message}` : null,
    form?.muhurtaCheck ? `\n✨ MUHURTA CHECK REQUESTED:` : null,
    form?.muhurtaCheck && form?.dob ? `DOB: ${form.dob}` : null,
    form?.muhurtaCheck && form?.tob ? `Time: ${form.tob}` : null,
    form?.muhurtaCheck && form?.pob ? `Place: ${form.pob}` : null,
  ].filter(Boolean);
  return lines.join("\n");
}

function buildSmsBookingText(form) {
  const lines = [
    "Booking request (Lucknow private car)",
    form?.tripType ? `Trip: ${form.tripType}` : null,
    form?.vehicle ? `Vehicle: ${form.vehicle}` : null,
    form?.pickup ? `Pickup: ${form.pickup}` : null,
    form?.drop ? `Drop: ${form.drop}` : null,
    form?.date ? `Date: ${form.date}` : null,
    form?.time ? `Time: ${form.time}` : null,
    form?.passengers ? `Passengers: ${form.passengers}` : null,
    form?.name ? `Name: ${form.name}` : null,
    form?.phone ? `My number: ${form.phone}` : null,
    form?.message ? `Notes: ${form.message}` : null,
  ].filter(Boolean);
  const text = lines.join("\n");
  return text.length > 600 ? `${text.slice(0, 590)}…` : text;
}

export default function Page19Client() {
  const shareChoices = ["19-house9-a", "19-house9-b"];
  const shareBaseUrl = "https://astro.aheadterra.com/19";
  const sharePageBase = "https://aheadterra.com/share";
  const shareImages = {
    "19-house9-a": {
      label: "9th House – Navam Bhava (Image 1)",
      image: "https://aheadterra.com/images/navam.jpg",
      description: "Luck, dharma, higher learning, long journeys, father and fortune.",
      slug: "navam-bhava",
      url: sharePageBase + "/navam-bhava",
    },
    "19-house9-b": {
      label: "9th House – Navam Bhava (Image 2)",
      image: "https://aheadterra.com/images/navam1.jpeg",
      description: "Alternate 9th house illustration — pilgrimage, philosophy, and higher studies.",
      slug: "navam-bhava-2",
      url: sharePageBase + "/navam-bhava-2",
    },
  };

  const [selected, setSelected] = useState("19-house9-a");

  const rideTypes = useMemo(
    () => [
      { label: "Airport", value: "Airport Pickup/Drop" },
      { label: "Local", value: "Local Sightseeing" },
      { label: "Outstation", value: "Outstation Trip" },
      { label: "Corporate", value: "Corporate Travel" },
    ],
    []
  );

  const vehicleOptions = useMemo(
    () => ["Toyota Glanza (Himanshu)", "Sedan (Partner car)", "SUV (Partner car)"],
    []
  );

  const travelGalleryItems = useMemo(
    () => [
      {
        src: "/images/Travel1.jpg",
        alt: "Himanshu Tiwari — private car booking contact in Lucknow",
      },
      {
        src: "/images/Travel2.jpg",
        alt: "Lucknow private car booking — travel photo 2",
      },
      {
        src: "/images/Travel3.jpg",
        alt: "Lucknow private car booking — travel photo 3",
      },
      {
        src: "/images/Travel5.jpg",
        alt: "Lucknow Airport (Amausi/LKO) private car pickup",
      },
      {
        src: "/images/Travel6.jpg",
        alt: "Toyota Glanza private car service in Lucknow",
      },
      {
        src: "/images/Travel7.jpg",
        alt: "Lucknow local sightseeing with private driver and guide",
      },
      {
        src: "/images/Travel8.jpg",
        alt: "Outstation trip from Lucknow with private car",
      },
      {
        src: "/images/Travel9.jpg",
        alt: "Comfortable private ride for airport drop and tours",
      },
      {
        src: "/images/Travel10.jpg",
        alt: "Lucknow travel meet-up point (cafe)",
      },
      {
        src: "/images/travel11.jpeg",
        alt: "Lucknow private car — clean ride experience",
      },
      {
        src: "/images/travel12.jpeg",
        alt: "Lucknow airport pickup — private car photo",
      },
      {
        src: "/images/travel13.jpeg",
        alt: "Outstation trip from Lucknow — private car service",
      },
      {
        src: "/images/travel14.jpeg",
        alt: "Lucknow local travel — private car photo",
      },
      {
        src: "/images/travel15.jpeg",
        alt: "Budget-friendly private taxi in Lucknow — car photo",
      },
    ],
    []
  );

  const keyPersonGalleryItems = useMemo(
    () => [
      { src: "/images/Travel1.jpg", alt: "Himanshu Tiwari — private car booking contact" },
      { src: "/images/Travel6.jpg", alt: "Toyota Glanza car" },
      { src: "/images/Travel5.jpg", alt: "Lucknow Airport (Amausi/LKO) private car pickup" },
      { src: "/images/Travel7.jpg", alt: "Lucknow local sightseeing with private driver" },
      { src: "/images/travel11.jpeg", alt: "Lucknow private car — clean ride experience" },
      { src: "/images/travel15.jpeg", alt: "Budget-friendly private taxi in Lucknow — car photo" },
    ],
    []
  );

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    pickup: "Lucknow Airport (Amausi / LKO)",
    drop: "",
    date: "",
    time: "",
    tripType: "Airport Pickup/Drop",
    vehicle: "Toyota Glanza (Himanshu)",
    passengers: "",
    message: "",
    muhurtaCheck: false, // Add this new field!
    dob: "",
    tob: "",
    pob: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [cabLocation, setCabLocation] = useState(null);
  const [cabLocationError, setCabLocationError] = useState("");
  const [cabPlace, setCabPlace] = useState(null);
  const [cabPlaceError, setCabPlaceError] = useState("");

  const [customerGeo, setCustomerGeo] = useState(null);
  const [customerGeoError, setCustomerGeoError] = useState("");
  const [distanceToCabMeters, setDistanceToCabMeters] = useState(null);
  const [distanceComputedAt, setDistanceComputedAt] = useState(0);

  const cabMapContainerRef = useRef(null);
  const cabLeafletMapRef = useRef(null);
  const cabMarkerRef = useRef(null);
  const [driverPin, setDriverPin] = useState("");
  const [driverModeOpen, setDriverModeOpen] = useState(false);
  const [driverSharing, setDriverSharing] = useState(false);
  const [driverShareError, setDriverShareError] = useState("");
  const [driverShareNotice, setDriverShareNotice] = useState("");
  const [driverLastSentAt, setDriverLastSentAt] = useState(0);
  const [wakeLockError, setWakeLockError] = useState("");
  const watchIdRef = useRef(null);
  const lastSentAtRef = useRef(0);
  const sendTimerRef = useRef(null);
  const wakeLockRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let intervalId;
    let inFlight = false;

    async function loadLatestCabLocation() {
      try {
        if (inFlight) return;
        inFlight = true;
        setCabLocationError("");
        const res = await fetch(`${API}/api/cab-location/latest`, { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (!cancelled) setCabLocation(null);
          if (!cancelled) setCabLocationError(data?.message || "Cab location unavailable right now.");
          return;
        }
        if (!cancelled) setCabLocation(data?.location || null);
      } catch (err) {
        console.error("Failed to load cab location", err);
        if (!cancelled) setCabLocationError("Cab location unavailable right now.");
      } finally {
        inFlight = false;
      }
    }

    loadLatestCabLocation();
    intervalId = setInterval(loadLatestCabLocation, 15000);

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    if (!cabLocation) {
      setCabPlace(null);
      setCabPlaceError("");
      return;
    }

    const place = {
      displayName: cabLocation.placeDisplayName,
      locality: cabLocation.placeLocality,
      city: cabLocation.placeCity,
      postcode: cabLocation.placePostcode,
      state: cabLocation.placeState,
      country: cabLocation.placeCountry,
    };

    const hasAny = Object.values(place).some((v) => String(v || "").trim());
    if (hasAny) {
      setCabPlace(place);
      setCabPlaceError("");
    } else {
      setCabPlace(null);
      setCabPlaceError("Location name will appear after next GPS update.");
    }
  }, [
    cabLocation?.placeDisplayName,
    cabLocation?.placeLocality,
    cabLocation?.placeCity,
    cabLocation?.placePostcode,
    cabLocation?.placeState,
    cabLocation?.placeCountry,
  ]);

  useEffect(() => {
    if (!cabMapContainerRef.current) return;
    if (!cabLocation?.lat || !cabLocation?.lng) return;

    const lat = Number(cabLocation.lat);
    const lng = Number(cabLocation.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    let cancelled = false;

    (async () => {
      try {
        const mod = await import("leaflet");
        const L = mod?.default || mod;
        if (cancelled) return;

        if (!cabLeafletMapRef.current) {
          const map = L.map(cabMapContainerRef.current, {
            zoomControl: true,
            attributionControl: true,
          }).setView([lat, lng], 14);

          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "© OpenStreetMap",
          }).addTo(map);

          const marker = L.marker([lat, lng], { icon: createCarIcon(L) }).addTo(map);
          cabLeafletMapRef.current = map;
          cabMarkerRef.current = marker;
        } else {
          const map = cabLeafletMapRef.current;
          const marker = cabMarkerRef.current;
          if (marker) marker.setLatLng([lat, lng]);
          map.setView([lat, lng], map.getZoom(), { animate: true });
        }
      } catch (err) {
        console.error("Failed to load Leaflet map", err);
      }
    })();

    return () => {
      cancelled = true;
      // keep map alive; cleaned up on unmount
    };
  }, [cabLocation?.lat, cabLocation?.lng]);

  useEffect(() => {
    const cabLat = Number(cabLocation?.lat);
    const cabLng = Number(cabLocation?.lng);
    const youLat = Number(customerGeo?.lat);
    const youLng = Number(customerGeo?.lng);
    if (!Number.isFinite(cabLat) || !Number.isFinite(cabLng) || !Number.isFinite(youLat) || !Number.isFinite(youLng)) {
      setDistanceToCabMeters(null);
      return;
    }
    setDistanceToCabMeters(haversineMeters(youLat, youLng, cabLat, cabLng));
    setDistanceComputedAt(Date.now());
  }, [cabLocation?.lat, cabLocation?.lng, customerGeo?.lat, customerGeo?.lng]);

  const requestCustomerLocation = () => {
    setCustomerGeoError("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setCustomerGeoError("Location is not supported on this device/browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        try {
          const lat = pos?.coords?.latitude;
          const lng = pos?.coords?.longitude;
          if (typeof lat !== "number" || typeof lng !== "number") throw new Error("Missing coordinates");
          setCustomerGeo({
            lat,
            lng,
            accuracy: pos?.coords?.accuracy,
            timestamp: pos?.timestamp,
          });
        } catch (e) {
          setCustomerGeoError("Unable to read your GPS location.");
        }
      },
      (err) => {
        setCustomerGeoError(err?.message || "Location permission denied.");
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    return () => {
      try {
        if (cabLeafletMapRef.current) {
          cabLeafletMapRef.current.remove();
          cabLeafletMapRef.current = null;
        }
        cabMarkerRef.current = null;
      } catch (err) {
        console.error("Leaflet map cleanup failed", err);
      }
    };
  }, []);

  function stopDriverSharing() {
    try {
      if (sendTimerRef.current) {
        clearInterval(sendTimerRef.current);
        sendTimerRef.current = null;
      }
      if (wakeLockRef.current) {
        wakeLockRef.current.release?.().catch(() => {});
        wakeLockRef.current = null;
      }
      const id = watchIdRef.current;
      if (id !== null && id !== undefined && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(id);
      }
    } catch (err) {
      console.error("stopDriverSharing failed", err);
    } finally {
      watchIdRef.current = null;
      setDriverSharing(false);
    }
  }

  async function sendCabLocation(position) {
    const coords = position?.coords;
    if (!coords) return;

    const now = Date.now();
    // Allow frequent updates but avoid spamming the backend.
    if (now - (lastSentAtRef.current || 0) < 10000) return;
    lastSentAtRef.current = now;

    const payload = {
      lat: coords.latitude,
      lng: coords.longitude,
      accuracy: coords.accuracy,
      heading: coords.heading,
      speed: coords.speed,
      clientTimestamp: position?.timestamp,
    };

    const res = await fetch(`${API}/api/cab-location/update`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-cab-pin": String(driverPin || "").trim(),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || "Failed to update cab location");
    }
    if (data?.location) setCabLocation(data.location);
    setDriverLastSentAt(Date.now());
  }

  async function startDriverSharing() {
    setDriverShareError("");
    setDriverShareNotice("");
    setWakeLockError("");

    const pin = String(driverPin || "").trim();
    if (!pin) {
      setDriverShareError("Enter your driver PIN to start.");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setDriverShareError("GPS not available in this browser.");
      return;
    }

    lastSentAtRef.current = 0;
    setDriverSharing(true);

    const onSuccess = async (pos) => {
      try {
        await sendCabLocation(pos);
        setDriverShareNotice("Sharing live location…");
      } catch (err) {
        console.error("Driver location update failed", err);
        setDriverShareError("Unable to send GPS update. Check PIN/network.");
      }
    };

    const onError = (err) => {
      console.error("Geolocation error", err);
      setDriverShareError(err?.message || "Location permission denied.");
    };

    try {
      // 1) Watch for movement updates.
      const id = navigator.geolocation.watchPosition(onSuccess, onError, {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 20000,
      });
      watchIdRef.current = id;

      // Keep screen awake when possible (helps prevent background throttling on mobile).
      try {
        if (typeof navigator !== "undefined" && navigator.wakeLock?.request) {
          wakeLockRef.current = await navigator.wakeLock.request("screen");
        }
      } catch (err) {
        setWakeLockError("Tip: keep screen ON for live updates (phone may pause GPS in background).");
      }

      // 2) Also force-send at least once per minute (even if stationary).
      const tick = () => {
        try {
          navigator.geolocation.getCurrentPosition(onSuccess, onError, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
        } catch (err) {
          console.error("getCurrentPosition failed", err);
        }
      };
      tick();
      // More aggressive tick helps keep "Last update" under ~1 minute while driver page is active.
      sendTimerRef.current = setInterval(tick, 30000);

      setDriverShareNotice("Waiting for GPS…");
    } catch (err) {
      console.error("watchPosition failed", err);
      setDriverShareError("Unable to start GPS sharing.");
      setDriverSharing(false);
    }
  }

  useEffect(() => {
    // If tab becomes visible again, attempt to re-acquire Wake Lock.
    const handler = async () => {
      if (!driverSharing) return;
      try {
        if (!wakeLockRef.current && typeof navigator !== "undefined" && navigator.wakeLock?.request) {
          wakeLockRef.current = await navigator.wakeLock.request("screen");
        }
        // Also force a GPS send when returning to the tab.
        try {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              sendCabLocation(pos).catch(() => {});
            },
            () => {},
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
          );
        } catch {
          // ignore
        }
      } catch {
        // ignore
      }
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handler);
      return () => document.removeEventListener("visibilitychange", handler);
    }
  }, [driverSharing]);

  useEffect(() => {
    return () => {
      stopDriverSharing();
    };
  }, []);

  const TOUR_DEPOSIT_PERCENT = 0.1;
  const tourPackages = useMemo(
    () => [
      {
        id: "tour-india-1day",
        priceUsd: 128.4,
        durationLabel: "1 day",
        title: "India — One‑Day Private Tour",
        enableDeposit: true,
      },
      {
        id: "tour-nepal-1day",
        priceUsd: 128.4,
        durationLabel: "1 day",
        title: "Nepal — One‑Day Private Tour",
        enableDeposit: true,
      },
    ],
    []
  );

  const [tourRequestById, setTourRequestById] = useState(() => ({}));

  const [paypalBusyPackageId, setPaypalBusyPackageId] = useState("");
  const [paypalNotice, setPaypalNotice] = useState("");
  const [paypalError, setPaypalError] = useState("");

  const whatsappBookingHref = useMemo(() => {
    const text = buildWhatsappBookingText(form);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }, [form]);

  const smsBookingHref = useMemo(() => {
    const body = buildSmsBookingText(form);
    return `${SMS_LINK}?body=${encodeURIComponent(body)}`;
  }, [form]);

  const createTourDepositPayPalOrder = async (pkg) => {
    if (typeof window === "undefined") throw new Error("PayPal checkout is only available in the browser.");
    if (!pkg?.enableDeposit) throw new Error("This package is request-only. Submit a booking request first.");
    const deposit = roundMoney(Number(pkg?.priceUsd || 0) * TOUR_DEPOSIT_PERCENT);
    if (!deposit) throw new Error("Deposit amount is invalid.");

    const urlBase = new URL(window.location.href);
    urlBase.searchParams.delete("token");
    urlBase.searchParams.delete("PayerID");
    urlBase.searchParams.delete("payerId");

    const returnUrl = new URL(urlBase.toString());
    returnUrl.searchParams.set("paypal", "success");
    returnUrl.searchParams.set("package", String(pkg?.id || ""));
    returnUrl.hash = "";

    const cancelUrl = new URL(urlBase.toString());
    cancelUrl.searchParams.set("paypal", "cancel");
    cancelUrl.searchParams.set("package", String(pkg?.id || ""));
    cancelUrl.hash = "";

    const descriptionParts = [
      "Tour booking deposit (10%)",
      pkg?.title ? `Package: ${pkg.title}` : null,
      form?.pickup ? `Pickup: ${String(form.pickup).trim()}` : null,
      form?.drop ? `Drop: ${String(form.drop).trim()}` : null,
      form?.date ? `Date: ${String(form.date).trim()}` : null,
    ].filter(Boolean);

    const payload = {
      amount: deposit.toFixed(2),
      currency: "USD",
      intent: "CAPTURE",
      description: descriptionParts.join(" | "),
      returnUrl: returnUrl.toString(),
      cancelUrl: cancelUrl.toString(),
      metadata: {
        product: "tour-deposit",
        packageId: String(pkg?.id || ""),
        packageTitle: String(pkg?.title || ""),
        fullPriceUsd: String(Number(pkg?.priceUsd || 0).toFixed(2)),
        depositPercent: String(TOUR_DEPOSIT_PERCENT),
      },
    };

    const response = await fetch(`${API}/api/paypal/order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const raw = await response.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      // ignore
    }

    if (!response.ok || !data?.id) {
      console.error("Create PayPal order failed:", { status: response.status, body: raw });
      throw new Error(data?.error || `Unable to create a PayPal order right now (HTTP ${response.status}).`);
    }

    const approveUrl = Array.isArray(data?.links)
      ? data.links.find((l) => l?.rel === "approve")?.href
      : "";
    if (!approveUrl) throw new Error("PayPal approval link not found.");

    return { orderId: data.id, approveUrl };
  };

  const captureTourPayPalOrder = async (orderId) => {
    const response = await fetch(`${API}/api/paypal/order/${encodeURIComponent(orderId)}/capture`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        metadata: {
          product: "tour-deposit",
          source: "page-19",
        },
      }),
    });

    const raw = await response.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      // ignore
    }

    if (!response.ok || !data) {
      console.error("Capture PayPal order failed:", { status: response.status, body: raw });
      throw new Error(data?.error || `Unable to capture the PayPal order right now (HTTP ${response.status}).`);
    }

    return data;
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paypalState = params.get("paypal");
    const token = params.get("token");

    if (paypalState === "cancel") {
      setPaypalNotice("Payment cancelled. You can still submit a booking request below.");
      setPaypalError("");
      params.delete("paypal");
      params.delete("token");
      params.delete("PayerID");
      params.delete("payerId");
      const cleaned =
        window.location.pathname +
        (params.toString() ? "?" + params.toString() : "") +
        (window.location.hash || "");
      window.history.replaceState({}, "", cleaned);
      return;
    }

    if (!token) return;
    let canceled = false;

    (async () => {
      try {
        setPaypalError("");
        setPaypalNotice("Finalizing your PayPal deposit…");
        await captureTourPayPalOrder(token);
        if (canceled) return;
        setPaypalNotice("Deposit received. Thank you — please submit your booking details in the form below.");
      } catch (err) {
        if (canceled) return;
        setPaypalError(err?.message || "Unable to finalize the PayPal payment.");
        setPaypalNotice("");
      } finally {
        params.delete("paypal");
        params.delete("token");
        params.delete("PayerID");
        params.delete("payerId");
        const cleaned =
          window.location.pathname +
          (params.toString() ? "?" + params.toString() : "") +
          (window.location.hash || "");
        window.history.replaceState({}, "", cleaned);
      }
    })();

    return () => {
      canceled = true;
    };
  }, []);

  const updateField = (key) => (event) => {
    const value = event?.target?.value ?? "";
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const todayIso = useMemo(() => toLocalISODate(new Date()), []);
  const tomorrowIso = useMemo(() => toLocalISODate(new Date(Date.now() + 24 * 60 * 60 * 1000)), []);
  const timePresets = useMemo(() => {
    const now = new Date();
    return [
      { label: "Now", value: toLocalHHMM(now) },
      { label: "+30 min", value: toLocalHHMM(addMinutes(now, 30)) },
      { label: "+1 hr", value: toLocalHHMM(addMinutes(now, 60)) },
    ];
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const name = form.name.trim();
    const phone = form.phone.trim();
    const email = form.email.trim();
    const drop = form.drop.trim();
    const normalizedDate = normalizeDateInput(form.date);

    if (!name) {
      setError("Please enter your name.");
      return;
    }
    if (!phone) {
      setError("Please enter your mobile/WhatsApp number.");
      return;
    }
    if (!drop) {
      setError("Please enter your drop location.");
      return;
    }
    if (!isSupportedDateInput(form.date)) {
      setError("Please select a valid travel date.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        name,
        phone,
        email,
        drop,
        date: normalizedDate,
        sourceUrl: typeof window !== "undefined" ? window.location.href : "",
      };

      const response = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.message || "Unable to send your enquiry right now. Please WhatsApp me.");
        return;
      }

      setNotice(data?.message || "Thanks! Your enquiry was sent.");
      setForm((prev) => ({
        ...prev,
        name: "",
        phone: "",
        email: "",
        drop: "",
        date: "",
        time: "",
        passengers: "",
        message: "",
      }));
    } catch (err) {
      console.error("Enquiry submit failed", err);
      setError("Network error: please try again or WhatsApp me.");
    } finally {
      setSubmitting(false);
    }
  }

  // --- small helpers (copied from other house pages) ---
  async function fetchFileFromUrl(url, name) {
    const res = await fetch(url);
    const blob = await res.blob();
    const ext = (url.split(".").pop() || "jpg").split("?")[0];
    return new File([blob], `${name}.${ext}`, { type: blob.type });
  }

  async function shareSelected() {
    try {
      const item = shareImages[selected];
      const file = await fetchFileFromUrl(item.image, selected);

      const slug =
        item.slug ||
        Object.keys(shareItems).find((k) => {
          const si = shareItems[k];
          return si && (si.image === item.image || `https://aheadterra.com${si.image}` === item.image);
        }) ||
        selected;

      const shareUrl = `${sharePageBase}/${encodeURIComponent(slug)}`;

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: item.label,
          text: item.description + "\n\n" + shareUrl,
          files: [file],
          url: shareUrl,
        });
        return;
      }

      window.open(shareUrl, "_blank", "noopener");
      return;
    } catch (e) {
      console.error(e);
    }

    window.open(shareImages[selected].image, "_blank", "noopener");
  }

  async function shareBoth() {
    try {
      const keys = Object.keys(shareImages);
      const files = await Promise.all(keys.map((k) => fetchFileFromUrl(shareImages[k].image, k)));

      const shareSlug = keys.map((k) => shareImages[k].slug || k).join("-");
      const shareUrl = `${sharePageBase}/${encodeURIComponent(shareSlug)}`;

      const shareText = `Navam Bhava illustrations\n\n${shareUrl}`;

      if (navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          title: "9th House – Navam Bhava (Images)",
          text: shareText,
          files,
          url: shareUrl,
        });
        return;
      }
    } catch (e) {
      console.error(e);
    }

    const fallbackKeys = Object.keys(shareImages);
    const fallbackSlugs = fallbackKeys.map((k) => shareImages[k].slug || k).join(",");
    window.open(`${sharePageBase}/${encodeURIComponent(fallbackSlugs)}`, "_blank", "noopener");
    fallbackKeys.forEach((k) => {
      const img = shareImages[k].image;
      if (img) window.open(img, "_blank", "noopener");
    });
  }
  // --- end helpers ---

  return (
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <section
          style={{
            display: "flex",
            flexWrap: "wrap",
            minHeight: 260,
            background: "#f9f9f9",
            borderBottom: "2px solid #bdbdbd",
          }}
        >
          <div
            className="home-image-col"
            style={{
              flex: "0 0 360px",
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              justifyContent: "flex-start",
            }}
          >
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start", justifyContent: "center" }}>
              <img
                src="/images/navam.jpg"
                alt="Navam Bhava – 9th House"
                style={{
                  width: "100%",
                  maxWidth: 360,
                  height: "auto",
                  objectFit: "cover",
                  borderRadius: 12,
                  boxShadow: "0 12px 26px rgba(0,0,0,0.12)",
                }}
              />
              <img
                src="/images/navam1.jpeg"
                alt="Navam Bhava – dharma & fortune"
                style={{
                  width: "100%",
                  maxWidth: 360,
                  height: "auto",
                  objectFit: "cover",
                  borderRadius: 12,
                  boxShadow: "0 12px 26px rgba(0,0,0,0.12)",
                }}
              />
            </div>

            <h2 style={{ color: "#0d47a1", margin: 0 }}>9th House – Navam Bhava (नवम भाव)</h2>
            <p style={{ margin: 0, color: "#555" }}>
              Dharma, luck, higher learning, long journeys, father, and spiritual law.
            </p>
          </div>

          <div
            className="home-content-col"
            style={{
              flex: "1 1 260px",
              padding: "24px 32px",
              display: "flex",
              flexDirection: "column",
              gap: 18,
              justifyContent: "center",
            }}
          >
            <UniversalShareBar shareChoices={shareChoices} shareImages={shareImages} shareBaseUrl={shareBaseUrl} />

            <h1>Ninth House (Navam Bhava) in Astrology: नवम भाव</h1>
            <p style={{ color: "#4a6071", lineHeight: 1.7 }}>
              <strong>Ninth House / नवम भाव</strong>
            </p>

            <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
              <li>Dharma, ethics, and higher purpose</li>
              <li>Luck, fortune, and benefic blessings</li>
              <li>Long-distance travel and pilgrimage</li>
              <li>Higher learning, philosophy, and religion</li>
              <li>Father, mentors, and auspicious guidance</li>
            </ul>

            <h2>Practical Notes</h2>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              The 9th house shows where the native finds meaning, luck, and higher purpose. Benefics here expand opportunities,
              grant fortunate breaks, and support long journeys and higher education.
            </p>

            <h2>Keywords & Concepts</h2>
            <ul style={{ marginLeft: 20, color: "#1f2a44" }}>
              <li>Fortune & providence</li>
              <li>Religion, philosophy & law</li>
              <li>Pilgrimage, travel & expatriation</li>
              <li>Teachers, mentors & the father</li>
              <li>Education, publishing & long-term study</li>
            </ul>

            <h2>Essence</h2>
            <p>
              The 9th house reveals how the native connects to the transcendent — through luck, faith, mentors, and journeys that broaden perspective.
            </p>

            <h2>Practical Guidance</h2>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              A strong 9th house supports long-term study, successful foreign travel, and fortunate legal outcomes. When afflicted,
              the 9th can point to missed opportunities or conflicts with belief systems, but it also offers lessons that enlarge the soul.
            </p>

            <figure style={{ margin: "0 0 12px 0", textAlign: "center" }}>
              <img
                src="/images/Rama.JPG"
                alt="Lord Rama - Ninth House example"
                style={{
                  width: "100%",
                  maxWidth: 360,
                  height: "auto",
                  borderRadius: 12,
                  boxShadow: "0 12px 26px rgba(0,0,0,0.12)",
                }}
              />
              <figcaption style={{ marginTop: 10, fontSize: 14, color: "#4a6071" }}>
                The Ninth house governs dharma, long journeys, and auspicious guidance.
              </figcaption>
            </figure>

            <h2>Lord Rama’s Ninth House Note</h2>
            <div style={{ color: "#274153", lineHeight: 1.6, marginBottom: 18 }}>
              <p>
                In Lord Rama’s horoscope (Cancer Ascendant), the 9th Bhava (House of Fortune and Dharma) is exceptionally powerful and defines his identity as
                Maryada Purushottam.
              </p>
              <p>
                <strong>Exalted Lord:</strong> The 9th house is Pisces, and its ruler, Jupiter, is exalted in the 1st house (Ascendant), creating a direct link
                between his soul and supreme righteousness (Dharma).
              </p>
              <p>
                <strong>Dharmic Foundation:</strong> This placement ensured that every action he took was rooted in divine law, making him the eternal benchmark for
                duty and ethical conduct.
              </p>
              <p>
                <strong>Father’s Influence:</strong> The 9th house represents the father; although he faced exile due to his father's promise, the strength of this
                house shows his unwavering obedience to King Dasharatha.
              </p>
              <p>
                <strong>Guru’s Grace:</strong> A strong 9th house brought him under the guidance of great sages like Vishwamitra and Vashistha, who equipped him with
                divine weapons and spiritual wisdom.
              </p>
              <p>
                <strong>Pilgrimage and Exile:</strong> Since the 9th house also relates to long travels, his 14-year exile became a spiritual journey that cleansed
                the earth of demonic forces and established Ram Rajya.
              </p>
            </div>

            <h2>🛠️ Ninth House: Practicalities</h2>
            <p>
              The 9th house is essential for students, pilgrims, clergy, and those seeking purpose through travel, education, or law.
            </p>

            <h2>Travel & Car Services for you</h2>
            <div style={{ color: "#1f2a44", lineHeight: 1.6, marginBottom: 18 }}>
              <p>
                The 9th house is the domain of travel, learning, and long journeys. As your professional travel coach, I offer chauffeur-driven car services for
                personalized tours, family trips, corporate travel, airport transfers, and outstation journeys in India.
              </p>

              <div style={{ marginTop: 14, padding: 12, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
                <h3 style={{ margin: "0 0 6px 0", color: "#0d366e" }}>Lucknow to Naimisharanya (Neemsar / Nimsar) — Outstation Taxi</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, margin: "8px 0 10px 0" }}>
                  <a
                    href="/images/Travel8.jpg"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "block", textDecoration: "none" }}
                    title="Open full image"
                  >
                    <img
                      src="/images/Travel8.jpg"
                      alt="Lucknow to Naimisharanya (Neemsar / Nimsar) taxi — private car booking"
                      loading="lazy"
                      style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                    />
                  </a>
                  <div>
                    <a
                      href="https://upload.wikimedia.org/wikipedia/commons/6/62/Naimisharanya_%28Neemsar%29_05.jpg"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "block", textDecoration: "none" }}
                      title="Open full image"
                    >
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/6/62/Naimisharanya_%28Neemsar%29_05.jpg"
                        alt="Naimisharanya (Neemsar) — destination photo"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                      />
                    </a>
                    <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071", lineHeight: 1.5 }}>
                      Destination photo: {" "}
                      <a
                        href="https://commons.wikimedia.org/wiki/File:Naimisharanya_(Neemsar)_05.jpg"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        Wikimedia Commons
                      </a>
                      {" "}• License:{" "}
                      <a
                        href="http://creativecommons.org/publicdomain/zero/1.0/deed.en"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        CC0
                      </a>
                      {" "}• Credit: Kshitij Vats 001
                    </div>
                  </div>
                </div>
                <p style={{ margin: "0 0 8px 0" }}>
                  Planning a spiritual trip from <strong>Lucknow to Naimisharanya</strong> (also called <strong>Neemsar</strong> / <strong>Nimsar</strong>)? It is
                  a famous pilgrimage place on the <strong>Sitapur Road</strong> side.
                </p>
                <p style={{ margin: "0 0 8px 0" }}>
                  Many devotees visit for temple darshan and the sacred atmosphere. In local tradition, it is remembered as a place of sages’ tapasya
                  (spiritual practice) and also linked to stories of <strong>Lord Vishnu’s Sudarshan Chakra</strong> (Vishnu Chakra) — as pilgrims commonly share.
                  (These are traditional beliefs.)
                </p>
                <p style={{ margin: "0 0 8px 0" }}>
                  If you want a smooth plan, we usually suggest an <strong>early morning start</strong> from Lucknow, comfortable breaks on the way, and enough
                  waiting time for darshan + prasad before returning.
                </p>
                <p style={{ margin: 0, fontSize: 14, color: "#4a6071" }}>
                  Book a same‑day round trip or an overnight plan: pickup from Lucknow city / <strong>LKO Airport</strong> / Charbagh, comfortable AC ride, flexible
                  waiting, and safe return.
                </p>

                <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                  <a
                    href={openMapsHref("Naimisharanya Neemsar Nimsar")}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Open in Google Maps
                  </a>
                  <a
                    href="https://en.wikipedia.org/wiki/Naimisharanya"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Read more (Wikipedia)
                  </a>
                </div>

                {ROUTE_YOUTUBE_EMBEDS.naimisharanya ? (
                  <div style={{ marginTop: 12, padding: 10, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                    <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 8 }}>Naimisharanya Video</div>
                    <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 12, overflow: "hidden", border: "1px solid #e5e7eb" }}>
                      <iframe
                        title="Naimisharanya video"
                        src={ROUTE_YOUTUBE_EMBEDS.naimisharanya}
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div style={{ marginTop: 14, padding: 12, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
                <h3 style={{ margin: "0 0 6px 0", color: "#0d366e" }}>Lucknow to Ayodhya — Outstation Taxi (Ram Mandir Visit)</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, margin: "8px 0 10px 0" }}>
                  <a
                    href="/images/Rama.JPG"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "block", textDecoration: "none" }}
                    title="Open full image"
                  >
                    <img
                      src="/images/Rama.JPG"
                      alt="Lucknow to Ayodhya cab — Ram Mandir visit private taxi"
                      loading="lazy"
                      style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                    />
                  </a>
                  <div>
                    <a
                      href="https://upload.wikimedia.org/wikipedia/commons/d/df/Ayodhya_Ram_Mandir_Inauguration_Day_Picture.jpg"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "block", textDecoration: "none" }}
                      title="Open full image"
                    >
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/d/df/Ayodhya_Ram_Mandir_Inauguration_Day_Picture.jpg"
                        alt="Ayodhya Ram Mandir — destination photo"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                      />
                    </a>
                    <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071", lineHeight: 1.5 }}>
                      Destination photo: {" "}
                      <a
                        href="https://commons.wikimedia.org/wiki/File:Ayodhya_Ram_Mandir_Inauguration_Day_Picture.jpg"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        Wikimedia Commons
                      </a>
                      {" "}• License:{" "}
                      <a
                        href="https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        GODL-India
                      </a>
                      {" "}• Credit: {stripHtml("Prime Minister's Office")}
                    </div>
                  </div>
                </div>
                <p style={{ margin: "0 0 8px 0" }}>
                  Need a private cab from <strong>Lucknow to Ayodhya</strong> for a comfortable family pilgrimage? Ayodhya is traditionally revered as the
                  <strong> city of Lord Rama</strong>, and many travelers plan darshan + time at the <strong>Saryu ghats</strong>.
                  A day trip is possible, but an overnight plan often feels more relaxed.
                </p>
                <p style={{ margin: "0 0 8px 0" }}>
                  For elders and families, a private car helps: you can start early, avoid rush, keep water/snacks, and stop as needed.
                </p>
                <p style={{ margin: 0, fontSize: 14, color: "#4a6071" }}>
                  Pickup from Lucknow / <strong>LKO Airport</strong> / Charbagh, flexible stop planning, and return drop as per your schedule.
                </p>

                <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                  <a
                    href={openMapsHref("Ayodhya Ram Mandir")}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Open in Google Maps
                  </a>
                  <a
                    href="https://en.wikipedia.org/wiki/Ayodhya"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Read more (Wikipedia)
                  </a>
                </div>

                {ROUTE_YOUTUBE_EMBEDS.ayodhya ? (
                  <div style={{ marginTop: 12, padding: 10, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                    <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 8 }}>Ayodhya Video</div>
                    <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 12, overflow: "hidden", border: "1px solid #e5e7eb" }}>
                      <iframe
                        title="Ayodhya video"
                        src={ROUTE_YOUTUBE_EMBEDS.ayodhya}
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div style={{ marginTop: 14, padding: 12, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
                <h3 style={{ margin: "0 0 6px 0", color: "#0d366e" }}>Lucknow to Varanasi (Kashi) — Outstation Taxi (Ghats & Temple Tour)</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, margin: "8px 0 10px 0" }}>
                  <a
                    href="/images/Travel10.jpg"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "block", textDecoration: "none" }}
                    title="Open full image"
                  >
                    <img
                      src="/images/Travel10.jpg"
                      alt="Lucknow to Varanasi (Kashi) taxi — ghats and temple tour private car"
                      loading="lazy"
                      style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                    />
                  </a>
                  <div>
                    <a
                      href="https://upload.wikimedia.org/wikipedia/commons/5/52/20160628_021143293_iOS.jpg"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "block", textDecoration: "none" }}
                      title="Open full image"
                    >
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/5/52/20160628_021143293_iOS.jpg"
                        alt="Varanasi (Kashi) — destination photo"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                      />
                    </a>
                    <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071", lineHeight: 1.5 }}>
                      Destination photo: {" "}
                      <a
                        href="https://commons.wikimedia.org/wiki/File:20160628_021143293_iOS.jpg"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        Wikimedia Commons
                      </a>
                      {" "}• License:{" "}
                      <a
                        href="https://creativecommons.org/licenses/by-sa/4.0"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        CC BY-SA 4.0
                      </a>
                      {" "}• Credit: {stripHtml("Unstable.atom")}
                    </div>
                  </div>
                </div>
                <p style={{ margin: "0 0 8px 0" }}>
                  Planning <strong>Lucknow to Varanasi</strong> (Kashi) for ghats, darshan, or family travel? Kashi is traditionally called the
                  <strong> city of Lord Shiva</strong>, famous for the Ganga ghats and temple visits.
                  This route is ideal as a <strong>2–3 day plan</strong> with relaxed driving and flexible city drop options.
                </p>
                <p style={{ margin: "0 0 8px 0" }}>
                  Common plans include <strong>Ganga Aarti</strong>, temple darshan, and local movement inside the city (traffic can be dense, so timing matters).
                </p>
                <p style={{ margin: 0, fontSize: 14, color: "#4a6071" }}>
                  Private car booking with AC comfort, safe driving, and trip timing based on your itinerary.
                </p>

                <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                  <a
                    href={openMapsHref("Varanasi Kashi Vishwanath Temple")}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Open in Google Maps
                  </a>
                  <a
                    href="https://en.wikipedia.org/wiki/Varanasi"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Read more (Wikipedia)
                  </a>
                </div>

                {ROUTE_YOUTUBE_EMBEDS.varanasi ? (
                  <div style={{ marginTop: 12, padding: 10, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                    <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 8 }}>Varanasi Video</div>
                    <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 12, overflow: "hidden", border: "1px solid #e5e7eb" }}>
                      <iframe
                        title="Varanasi video"
                        src={ROUTE_YOUTUBE_EMBEDS.varanasi}
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div style={{ marginTop: 14, padding: 12, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
                <h3 style={{ margin: "0 0 6px 0", color: "#0d366e" }}>Lucknow to Prayagraj (Allahabad) — Outstation Taxi (Sangam Visit)</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, margin: "8px 0 10px 0" }}>
                  <a
                    href="/images/Travel2.jpg"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "block", textDecoration: "none" }}
                    title="Open full image"
                  >
                    <img
                      src="/images/Travel2.jpg"
                      alt="Lucknow to Prayagraj (Allahabad) taxi — Triveni Sangam visit private cab"
                      loading="lazy"
                      style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                    />
                  </a>
                  <div>
                    <a
                      href="https://upload.wikimedia.org/wikipedia/commons/0/06/Akbar_Fort_Allahabad.jpg"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "block", textDecoration: "none" }}
                      title="Open full image"
                    >
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/0/06/Akbar_Fort_Allahabad.jpg"
                        alt="Prayagraj (Allahabad) — destination photo"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                      />
                    </a>
                    <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071", lineHeight: 1.5 }}>
                      Destination photo: {" "}
                      <a
                        href="https://commons.wikimedia.org/wiki/File:Akbar_Fort_Allahabad.jpg"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        Wikimedia Commons
                      </a>
                      {" "}• License:{" "}
                      <a
                        href="https://creativecommons.org/licenses/by-sa/4.0"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        CC BY-SA 4.0
                      </a>
                      {" "}• Credit: {stripHtml("Vyomtripathi")}
                    </div>
                  </div>
                </div>
                <p style={{ margin: "0 0 8px 0" }}>
                  Book a <strong>Lucknow to Prayagraj</strong> private cab for <strong>Triveni Sangam</strong> visits, events, exams, or family travel. Prayagraj is
                  traditionally known for the Sangam of holy rivers and is often visited for a spiritual dip and temple visits.
                  Same‑day round trips are possible depending on your schedule.
                </p>
                <p style={{ margin: "0 0 8px 0" }}>
                  During big event seasons, roads can get busier — a pre-booked private car helps you manage timing and comfort.
                </p>
                <p style={{ margin: 0, fontSize: 14, color: "#4a6071" }}>
                  Door-to-door pickup and flexible waiting time for key stops.
                </p>

                <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                  <a
                    href={openMapsHref("Triveni Sangam Prayagraj")}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Open in Google Maps
                  </a>
                  <a
                    href="https://en.wikipedia.org/wiki/Prayagraj"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Read more (Wikipedia)
                  </a>
                </div>

                {ROUTE_YOUTUBE_EMBEDS.prayagraj ? (
                  <div style={{ marginTop: 12, padding: 10, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                    <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 8 }}>Prayagraj Video</div>
                    <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 12, overflow: "hidden", border: "1px solid #e5e7eb" }}>
                      <iframe
                        title="Prayagraj video"
                        src={ROUTE_YOUTUBE_EMBEDS.prayagraj}
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div style={{ marginTop: 14, padding: 12, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
                <h3 style={{ margin: "0 0 6px 0", color: "#0d366e" }}>Lucknow to Chitrakoot — Outstation Taxi (Heritage & Pilgrimage)</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, margin: "8px 0 10px 0" }}>
                  <a
                    href="/images/Raghuvansh.jpg"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "block", textDecoration: "none" }}
                    title="Open full image"
                  >
                    <img
                      src="/images/Raghuvansh.jpg"
                      alt="Lucknow to Chitrakoot cab — heritage and pilgrimage private taxi"
                      loading="lazy"
                      style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                    />
                  </a>
                  <div>
                    <a
                      href="https://upload.wikimedia.org/wikipedia/commons/e/e2/Chitrakoot_bathing_ghats_on_the_Mandakini_River_INDIA.jpg"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "block", textDecoration: "none" }}
                      title="Open full image"
                    >
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/e/e2/Chitrakoot_bathing_ghats_on_the_Mandakini_River_INDIA.jpg"
                        alt="Chitrakoot — Mandakini river ghats destination photo"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                      />
                    </a>
                    <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071", lineHeight: 1.5 }}>
                      Destination photo: {" "}
                      <a
                        href="https://commons.wikimedia.org/wiki/File:Chitrakoot_bathing_ghats_on_the_Mandakini_River_INDIA.jpg"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        Wikimedia Commons
                      </a>
                      {" "}• License:{" "}
                      <a
                        href="https://creativecommons.org/licenses/by/2.0"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        CC BY 2.0
                      </a>
                      {" "}• Credit: Bob K
                    </div>
                  </div>
                </div>
                <p style={{ margin: "0 0 8px 0" }}>
                  Looking for a calm <strong>Lucknow to Chitrakoot</strong> trip? Chitrakoot is traditionally linked with the
                  <strong> Ram Van Gaman</strong> journey and is visited for temples, ghats, and parikrama-style pilgrim walks.
                  Many visitors plan an overnight stay for a peaceful heritage travel experience.
                </p>
                <p style={{ margin: "0 0 8px 0" }}>
                  A private car is helpful here because you can pace the trip, take breaks, and keep the return flexible.
                </p>
                <p style={{ margin: 0, fontSize: 14, color: "#4a6071" }}>
                  Ideal for families and elders: smooth driving, rest stops, and flexible return plan.
                </p>

                <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                  <a
                    href={openMapsHref("Chitrakoot Uttar Pradesh")}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Open in Google Maps
                  </a>
                  <a
                    href="https://en.wikipedia.org/wiki/Chitrakoot,_Uttar_Pradesh"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Read more (Wikipedia)
                  </a>
                </div>

                {ROUTE_YOUTUBE_EMBEDS.chitrakoot ? (
                  <div style={{ marginTop: 12, padding: 10, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                    <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 8 }}>Chitrakoot Video</div>
                    <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 12, overflow: "hidden", border: "1px solid #e5e7eb" }}>
                      <iframe
                        title="Chitrakoot video"
                        src={ROUTE_YOUTUBE_EMBEDS.chitrakoot}
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div style={{ marginTop: 14, padding: 12, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
                <h3 style={{ margin: "0 0 6px 0", color: "#0d366e" }}>Lucknow to Vindhyachal (Mirzapur) — Outstation Taxi (Temple Visit)</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, margin: "8px 0 10px 0" }}>
                  <a
                    href="/images/Travel9.jpg"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "block", textDecoration: "none" }}
                    title="Open full image"
                  >
                    <img
                      src="/images/Travel9.jpg"
                      alt="Lucknow to Vindhyachal (Mirzapur) taxi — temple visit private cab"
                      loading="lazy"
                      style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                    />
                  </a>
                  <div>
                    <a
                      href="https://upload.wikimedia.org/wikipedia/commons/2/24/Maa_Vindhyavasini_temple%2C_Vindhyachal.jpg"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "block", textDecoration: "none" }}
                      title="Open full image"
                    >
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/2/24/Maa_Vindhyavasini_temple%2C_Vindhyachal.jpg"
                        alt="Vindhyachal (Mirzapur) — Maa Vindhyavasini temple destination photo"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={{ width: "100%", height: ROUTE_THUMB_HEIGHT, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb", cursor: "zoom-in" }}
                      />
                    </a>
                    <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071", lineHeight: 1.5 }}>
                      Destination photo: {" "}
                      <a
                        href="https://commons.wikimedia.org/wiki/File:Maa_Vindhyavasini_temple,_Vindhyachal.jpg"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        Wikimedia Commons
                      </a>
                      {" "}• License:{" "}
                      <a
                        href="https://creativecommons.org/licenses/by-sa/3.0"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        CC BY-SA 3.0
                      </a>
                      {" "}• Credit: {stripHtml("Godric_ki_Kothri")}
                    </div>
                  </div>
                </div>
                <p style={{ margin: "0 0 8px 0" }}>
                  Need a <strong>Lucknow to Vindhyachal</strong> cab for temple visits in the Mirzapur side? Vindhyachal is traditionally associated with
                  <strong> Shakti worship</strong> and is visited for temple darshan and peaceful hill-side vibes.
                  Many travelers combine Vindhyachal with nearby Prayagraj / Varanasi travel as well.
                </p>
                <p style={{ margin: "0 0 8px 0" }}>
                  If you share your preferred darshan timing, I’ll help you plan a comfortable start time and breaks.
                </p>
                <p style={{ margin: 0, fontSize: 14, color: "#4a6071" }}>
                  Share your pickup and plan — I’ll suggest a comfortable schedule and confirm availability.
                </p>

                <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                  <a
                    href={openMapsHref("Vindhyachal Temple Mirzapur")}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Open in Google Maps
                  </a>
                  <a
                    href="https://en.wikipedia.org/wiki/Vindhyachal"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Read more (Wikipedia)
                  </a>
                </div>

                {ROUTE_YOUTUBE_EMBEDS.vindhyachal ? (
                  <div style={{ marginTop: 12, padding: 10, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                    <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 8 }}>Vindhyachal Video</div>
                    <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 12, overflow: "hidden", border: "1px solid #e5e7eb" }}>
                      <iframe
                        title="Vindhyachal video"
                        src={ROUTE_YOUTUBE_EMBEDS.vindhyachal}
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <ul>
                <li>Private Chauffeur Service</li>
                <li>Airport Pickup and Drop</li>
                <li>Outstation Trips</li>
                <li>Sightseeing Tours</li>
                <li>Travel Guide Services</li>
                <li>Personalized Tour Packages</li>
                <li>Corporate Travel</li>
                <li>Family Trips</li>
              </ul>
              <p>
                All services are delivered with a focus on safety, comfort, flexibility, and professionalism. Enjoy a reliable and friendly travel experience for
                every journey.
              </p>
              <p style={{ marginTop: 16 }}>
                <strong>Contact:</strong> <a href="mailto:himanshu@aheadterra.com">himanshu@aheadterra.com</a>
              </p>

              <div style={{ marginTop: 16, padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 8 }}>Travel Video</div>
                <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 12, overflow: "hidden", border: "1px solid #e5e7eb" }}>
                  <iframe
                    title="AheadTerra travel video"
                    src="https://drive.google.com/file/d/1oAFl3ANo0MDy109VMQ_6o_mDXTt5SE6Z/preview"
                    allow="autoplay; encrypted-media"
                    allowFullScreen
                    style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }}
                  />
                </div>
                <div style={{ marginTop: 8, fontSize: 13, color: "#4a6071" }}>
                  If the video doesn’t load, open it here:{" "}
                  <a
                    href="https://drive.google.com/file/d/1oAFl3ANo0MDy109VMQ_6o_mDXTt5SE6Z/view"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    View on Google Drive
                  </a>
                </div>
              </div>

              <div style={{ marginTop: 16, padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 8 }}>Your Live Cab Location (Track & Book)</div>
                <p style={{ margin: 0, color: "#274153" }}>
                  You can check my cab’s latest location and then book me on WhatsApp/call.
                </p>

                {cabLocation ? (
                  <>
                    <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                      <div style={{ fontSize: 13, color: "#4a6071" }}>
                        Last update: <strong>{formatAge(cabLocation?.ageMs)}</strong>
                      </div>
                      <a
                        href={`https://www.google.com/maps?q=${encodeURIComponent(`${cabLocation.lat},${cabLocation.lng}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        Open in Google Maps
                      </a>
                      <a
                        href={WHATSAPP_LINK}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        Book on WhatsApp
                      </a>
                    </div>

                    <div style={{ marginTop: 8, fontSize: 13, color: "#274153", lineHeight: 1.5 }}>
                      <div>
                        <strong>Your cab Location:</strong>{" "}
                        {cabPlace ? formatCabLocationLine(cabPlace) : cabPlaceError || "Loading location name…"}
                      </div>

                      <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                        <div>
                          <strong>Distance to cab:</strong>{" "}
                          {distanceToCabMeters !== null ? formatDistance(distanceToCabMeters) : "—"}
                          {customerGeo?.accuracy ? (
                            <span style={{ color: "#4a6071" }}>{` (your GPS ±${Math.round(Number(customerGeo.accuracy))}m)`}</span>
                          ) : null}
                        </div>

                        {distanceToCabMeters !== null ? (
                          <div style={{ color: "#4a6071", fontSize: 13 }}>
                            <strong>ETA (approx):</strong> {formatEtaFromDistance(distanceToCabMeters, 25) || "—"}
                          </div>
                        ) : null}

                        <button
                          type="button"
                          onClick={requestCustomerLocation}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 10,
                            border: "1px solid #0d47a1",
                            background: "#f4f8ff",
                            color: "#0d47a1",
                            fontWeight: 900,
                            cursor: "pointer",
                          }}
                        >
                          {customerGeo ? "Refresh my location" : "Use my location"}
                        </button>

                        {distanceComputedAt ? (
                          <div style={{ fontSize: 12, color: "#4a6071" }}>{`Updated ${formatAge(Date.now() - distanceComputedAt)}`}</div>
                        ) : null}
                      </div>

                      {customerGeoError ? <div style={{ marginTop: 4, fontSize: 12, color: "#7a0b0b" }}>{customerGeoError}</div> : null}
                    </div>

                    <div
                      ref={cabMapContainerRef}
                      style={{ marginTop: 10, width: "100%", height: 320, borderRadius: 12, overflow: "hidden", border: "1px solid #e5e7eb" }}
                    />
                    <div style={{ marginTop: 8, fontSize: 12, color: "#4a6071" }}>
                      GPS accuracy: {cabLocation?.accuracy ? `${Math.round(Number(cabLocation.accuracy))}m` : "—"}
                    </div>
                  </>
                ) : (
                  <div style={{ marginTop: 8, fontSize: 13, color: "#4a6071" }}>
                    {cabLocationError || "Cab location will appear here when driver sharing is ON."}
                  </div>
                )}

                <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px dashed #d1d9de" }}>
                  <button
                    type="button"
                    onClick={() => setDriverModeOpen((v) => !v)}
                    style={{
                      padding: "9px 12px",
                      borderRadius: 10,
                      border: "1px solid #0d47a1",
                      background: "#f4f8ff",
                      color: "#0d47a1",
                      fontWeight: 900,
                      cursor: "pointer",
                    }}
                  >
                    {driverModeOpen ? "Hide Driver Mode" : "Driver Mode (PIN)"}
                  </button>

                  {driverModeOpen ? (
                    <div style={{ marginTop: 10, display: "grid", gap: 10 }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10, alignItems: "end" }}>
                        <div>
                          <label htmlFor="cab-pin" style={{ display: "block", fontWeight: 800, marginBottom: 6, color: "#1f2a44" }}>
                            Driver PIN
                          </label>
                          <input
                            id="cab-pin"
                            value={driverPin}
                            onChange={(e) => setDriverPin(e.target.value)}
                            placeholder="Enter PIN"
                            style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                          />
                        </div>

                        {driverSharing ? (
                          <button
                            type="button"
                            onClick={stopDriverSharing}
                            style={{
                              padding: "10px 14px",
                              borderRadius: 10,
                              border: "1px solid #7a0b0b",
                              background: "#fff3f3",
                              color: "#7a0b0b",
                              fontWeight: 900,
                              cursor: "pointer",
                              height: 42,
                            }}
                          >
                            Stop Sharing
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={startDriverSharing}
                            style={{
                              padding: "10px 14px",
                              borderRadius: 10,
                              border: "1px solid #0d47a1",
                              background: "#0d47a1",
                              color: "#fff",
                              fontWeight: 900,
                              cursor: "pointer",
                              height: 42,
                            }}
                          >
                            Start Sharing
                          </button>
                        )}
                      </div>

                      {driverShareError ? (
                        <div style={{ background: "#fff3f3", border: "1px solid #ffd2d2", color: "#7a0b0b", padding: 10, borderRadius: 10 }}>
                          {driverShareError}
                        </div>
                      ) : null}
                      {driverShareNotice ? (
                        <div style={{ background: "#f4f8ff", border: "1px solid #d9e8ff", color: "#0d366e", padding: 10, borderRadius: 10 }}>
                          {driverShareNotice}
                          {driverLastSentAt ? (
                            <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071" }}>
                              Last sent: <strong>{formatAge(Date.now() - driverLastSentAt)}</strong>
                            </div>
                          ) : null}
                          {wakeLockError ? (
                            <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071" }}>{wakeLockError}</div>
                          ) : null}
                        </div>
                      ) : null}

                      <div style={{ fontSize: 12, color: "#4a6071" }}>
                        Note: Your phone must keep this page open and location permission allowed. Some mobiles pause GPS in background.
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            <h3>Essence</h3>
            <p>The 9th house shows how faith, study, and long journeys expand a life toward its highest meaning.</p>

            {/* App-style booking section appended below the original Navam Bhava article */}
            <h2 id="book-ride" style={{ marginTop: 26 }}>Book a Ride (Lucknow) — App Style</h2>
            <p style={{ color: "#274153", lineHeight: 1.7, marginTop: 0 }}>
              For airport pickup/drop, local sightseeing, and outstation trips, you can book directly here. I’m the key contact person for my Toyota Glanza and
              2–3 partner cars via agency contacts.
            </p>

            <div style={{ marginTop: 10, padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
              <h3 style={{ margin: "0 0 6px 0", color: "#0d366e" }}>Premium Multi‑Day Driver‑Guide (India & Nepal) — ToursByLocals / GoWithGuide Style</h3>
              <p style={{ margin: 0, color: "#274153", lineHeight: 1.7 }}>
                If you’re an international traveler or planning a premium, multi‑day journey, I can work as your <strong>dedicated driver‑guide</strong> and help you
                build a safe, precise itinerary across India and Nepal (subject to local rules and route feasibility).
              </p>
              <ul style={{ margin: "10px 0 0 18px", color: "#1f2a44", lineHeight: 1.7 }}>
                <li><strong>High-end overland tours:</strong> multi-day planning, daily routing, hotel-to-hotel logistics</li>
                <li><strong>Vehicle options:</strong> access to both <strong>white plate</strong> and <strong>commercial yellow plate</strong> vehicles (as needed)</li>
                <li><strong>Experienced hill driving:</strong> mountain & hill routes (e.g., Nainital and Kathmandu region)</li>
                <li><strong>Identity & compliance:</strong> Indian passport holder with a valid driver license; international guests welcome</li>
                <li><strong>Safety-first support:</strong> government-vetted security licensing (availability depends on local laws and client needs)</li>
              </ul>
              <div style={{ marginTop: 10, padding: 12, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
                <div style={{ fontWeight: 900, color: "#0d366e", marginBottom: 6 }}>Driver‑Guide Profile (for international & premium travelers)</div>
                <p style={{ margin: 0, color: "#274153", lineHeight: 1.7 }}>
                  Welcome to South Asia — I’m Himanshu, a 43‑year‑old professional <strong>driver‑guide</strong> based in Lucknow, Uttar Pradesh (India). I specialize in
                  high‑end, multi‑day overland travel across India and Nepal, designed with the precision of a computer engineering background. Travel in the crisp
                  comfort of a private car (Toyota Glanza and other vehicle options as needed), with careful routing, timing, and on‑ground coordination — from major
                  cities like Delhi and Mumbai to hill routes and valleys around Kathmandu. Safety, reliability, and a seamless guest experience are my top priorities.
                </p>
                <div style={{ marginTop: 8, fontSize: 13, color: "#4a6071" }}>
                  If you like marketplace-style experiences such as <strong>ToursByLocals</strong> or <strong>GoWithGuide</strong>, you can book the same style of premium service directly here.
                </div>
              </div>

              <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                  <div style={{ fontWeight: 900, color: "#0d366e", marginBottom: 6 }}>Tours — India (major cities & routes)</div>
                  <ul style={{ margin: "0 0 10px 18px", color: "#1f2a44", lineHeight: 1.7 }}>
                    <li>Delhi NCR • Agra (Taj Mahal) • Jaipur</li>
                    <li>Lucknow • Ayodhya • Varanasi • Prayagraj</li>
                    <li>Mumbai • Udaipur • Jodhpur • Amritsar</li>
                    <li>Rishikesh • Haridwar • Nainital (hills)</li>
                  </ul>
                  <a href="#tour-packages" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>
                    Book this tour (use booking form)
                  </a>
                </div>

                <div style={{ padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                  <div style={{ fontWeight: 900, color: "#0d366e", marginBottom: 6 }}>Tours — Nepal (major cities & places)</div>
                  <ul style={{ margin: "0 0 10px 18px", color: "#1f2a44", lineHeight: 1.7 }}>
                    <li>Kathmandu Valley (Kathmandu • Bhaktapur • Patan)</li>
                    <li>Pokhara</li>
                    <li>Nagarkot (sunrise viewpoints)</li>
                    <li>Chitwan National Park</li>
                    <li>Lumbini</li>
                  </ul>
                  <a href="#tour-packages" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>
                    Book this tour (use booking form)
                  </a>
                </div>
              </div>

              <div style={{ marginTop: 10, fontSize: 13, color: "#4a6071" }}>
                Tip: In the booking form, select <strong>Outstation Trip</strong> and write your multi‑day plan (cities + dates + number of travelers) in <strong>Notes</strong>.
              </div>

              <div id="tour-packages" style={{ marginTop: 12, padding: 12, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
                <div style={{ fontWeight: 900, color: "#0d366e", marginBottom: 6 }}>Sample Tour Packages (PayPal deposit)</div>
                <div style={{ fontSize: 13, color: "#4a6071", marginBottom: 10, lineHeight: 1.6 }}>
                  Base price is for <strong>1 day</strong>. For multi‑day tours, each extra day is an additional payment (share your number of days in Notes and I’ll confirm the total).
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
                  {tourPackages.map((pkg) => {
                    const deposit = roundMoney(Number(pkg.priceUsd) * TOUR_DEPOSIT_PERCENT);
                    const busy = paypalBusyPackageId === pkg.id;
                    const req = tourRequestById?.[pkg.id] || {};
                    return (
                      <div key={pkg.id} style={{ padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                        {typeof pkg.priceUsd === "number" ? (
                          <div style={{ fontSize: 22, fontWeight: 950, color: "#1f2a44" }}>{formatUsdLine(pkg.priceUsd)}</div>
                        ) : (
                          <div style={{ fontSize: 22, fontWeight: 950, color: "#1f2a44" }}>Request Booking</div>
                        )}

                        {pkg.enableDeposit && typeof pkg.priceUsd === "number" ? (
                          <div style={{ marginTop: 4, fontWeight: 900, color: "#0d366e" }}>Book with a 10% deposit ({formatUsdLine(deposit)})</div>
                        ) : (
                          <div style={{ marginTop: 4, fontWeight: 900, color: "#0d366e" }}>Request booking first (price confirmation on WhatsApp)</div>
                        )}

                        <div style={{ marginTop: 10, color: "#1f2a44", lineHeight: 1.65 }}>
                          <div style={{ fontWeight: 950, color: "#0d366e" }}>{pkg.title}</div>
                          <div style={{ fontWeight: 900 }}>{pkg.durationLabel}</div>
                          <div>Private transportation</div>
                          <div>Private tour for 1-2 people</div>
                        </div>

                        <div style={{ marginTop: 10, display: "grid", gap: 10 }}>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                            <div>
                              <label htmlFor={`tour-party-${pkg.id}`} style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                                Your party size
                              </label>
                              <input
                                id={`tour-party-${pkg.id}`}
                                inputMode="numeric"
                                value={String(req.partySize || "")}
                                onChange={(e) => {
                                  const next = e?.target?.value ?? "";
                                  setTourRequestById((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...((prev && prev[pkg.id]) || {}), partySize: next },
                                  }));
                                }}
                                placeholder="e.g. 2"
                                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                              />
                            </div>
                            <div>
                              <label htmlFor={`tour-cat-${pkg.id}`} style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                                Category
                              </label>
                              <select
                                id={`tour-cat-${pkg.id}`}
                                value={String(req.category || "Hatchback (Toyota Glanza)")}
                                onChange={(e) => {
                                  const next = e?.target?.value ?? "Hatchback (Toyota Glanza)";
                                  setTourRequestById((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...((prev && prev[pkg.id]) || {}), category: next },
                                  }));
                                }}
                                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                              >
                                <option value="Hatchback (Toyota Glanza)">Hatchback (Toyota Glanza)</option>
                                <option value="Sedan">Sedan</option>
                                <option value="SUV">SUV</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <LocationInput
                              id={`tour-start-${pkg.id}`}
                              label="Your start location (pickup city/airport/hotel in India/Nepal)"
                              value={String(req.startLocation || "")}
                              onChange={(next) => {
                                setTourRequestById((prev) => ({
                                  ...prev,
                                  [pkg.id]: { ...((prev && prev[pkg.id]) || {}), startLocation: next },
                                }));
                              }}
                              placeholder="Type your pickup city / airport / hotel"
                              required={false}
                              quickPicks={[...LUCKNOW_QUICK_PICKS, ...UP_QUICK_PICKS]}
                              showUseMyLocation
                            />
                          </div>

                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                            <div>
                              <DateField
                                id={`tour-date-${pkg.id}`}
                                label="Tour date"
                                value={String(req.tourDate || "")}
                                onChange={(next) => {
                                  setTourRequestById((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...((prev && prev[pkg.id]) || {}), tourDate: next },
                                  }));
                                }}
                                min={todayIso}
                                compact
                              />
                            </div>
                            <div>
                              <TimeField
                                id={`tour-time-${pkg.id}`}
                                label="Start time"
                                value={String(req.startTime || "")}
                                onChange={(next) => {
                                  setTourRequestById((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...((prev && prev[pkg.id]) || {}), startTime: next },
                                  }));
                                }}
                                compact
                              />
                            </div>
                          </div>

                          <div>
                            <label htmlFor={`tour-notes-${pkg.id}`} style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                              Notes (days, places, special request)
                            </label>
                            <textarea
                              id={`tour-notes-${pkg.id}`}
                              value={String(req.notes || "")}
                              onChange={(e) => {
                                const next = e?.target?.value ?? "";
                                setTourRequestById((prev) => ({
                                  ...prev,
                                  [pkg.id]: { ...((prev && prev[pkg.id]) || {}), notes: next },
                                }));
                              }}
                              placeholder="Example: 3 days total (extra days payment). Delhi → Agra → Jaipur. Pickup hotel 9:00 AM."
                              rows={2}
                              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                            />
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12, alignItems: "center" }}>
                          <button
                            type="button"
                            onClick={() => {
                              const partySize = String(req.partySize || "").trim();
                              const tourDate = String(req.tourDate || "").trim();
                              const startTime = String(req.startTime || "").trim();
                              const category = String(req.category || "Hatchback (Toyota Glanza)").trim();
                              const startLocation = String(req.startLocation || "").trim();
                              const packageNotes = String(req.notes || "").trim();

                              setForm((prev) => ({
                                ...prev,
                                tripType: "Local Sightseeing",
                                passengers: partySize || prev.passengers,
                                date: tourDate || prev.date,
                                time: startTime || prev.time,
                                pickup: startLocation || prev.pickup,
                                vehicle:
                                  category === "Hatchback (Toyota Glanza)"
                                    ? "Toyota Glanza (Himanshu)"
                                    : category === "SUV"
                                    ? "SUV (Partner car)"
                                    : category === "Sedan"
                                      ? "Sedan (Partner car)"
                                      : prev.vehicle,
                                message: [
                                  `TOUR REQUEST: ${pkg.title} (${pkg.durationLabel})`,
                                  "Duration: 1 day (extra days: additional payment)",
                                  `Transportation: Private Transportation`,
                                  `Category: ${category || "Hatchback (Toyota Glanza)"}`,
                                  startLocation ? `Start location (India pickup): ${startLocation}` : null,
                                  partySize ? `Party size: ${partySize}` : null,
                                  tourDate ? `Tour date: ${tourDate}` : null,
                                  startTime ? `Start time: ${startTime}` : null,
                                  packageNotes ? `Package notes: ${packageNotes}` : null,
                                  prev.message ? `Notes: ${prev.message}` : null,
                                ]
                                  .filter(Boolean)
                                  .join("\n"),
                              }));

                              try {
                                document.getElementById("ride-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
                              } catch {
                                // ignore
                              }
                            }}
                            style={{
                              display: "inline-block",
                              padding: "10px 12px",
                              borderRadius: 10,
                              border: "1px solid #0d47a1",
                              background: "#0d47a1",
                              color: "#fff",
                              fontWeight: 900,
                              textDecoration: "none",
                              cursor: "pointer",
                            }}
                          >
                            Request Booking
                          </button>

                          {pkg.enableDeposit ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                setPaypalError("");
                                setPaypalNotice("");
                                setPaypalBusyPackageId(pkg.id);
                                try {
                                  const { approveUrl } = await createTourDepositPayPalOrder(pkg);
                                  window.location.href = approveUrl;
                                } catch (err) {
                                  setPaypalError(err?.message || "Unable to start PayPal checkout.");
                                } finally {
                                  setPaypalBusyPackageId("");
                                }
                              }}
                              style={{
                                padding: "10px 12px",
                                borderRadius: 10,
                                border: "1px solid #d1d9de",
                                background: "#fff",
                                color: "#1f2a44",
                                fontWeight: 950,
                                cursor: busy ? "not-allowed" : "pointer",
                              }}
                            >
                              {busy ? "Opening PayPal…" : "Pay 10% deposit (PayPal)"}
                            </button>
                          ) : null}
                        </div>

                        <div style={{ marginTop: 10, fontSize: 13, color: "#4a6071" }}>
                          <a href="/terms" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>
                            View our cancellation policy
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginTop: 12, padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                  <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 6 }}>Transportation Details</div>
                  <div style={{ color: "#1f2a44", lineHeight: 1.75 }}>
                    <div><strong>Type:</strong> Private Transportation / <strong>Category:</strong> Suv</div>
                    <div>* Luxury A/C comfortable Car with a professional chauffeur.</div>
                    <div>* Hatchback (Toyota Glanza) up to 2 people.</div>
                    <div>* Sedan type car up to 2 people.</div>
                    <div>* SUV type car up to 4 people.</div>
                    <div>* Van, more than 5 people.</div>
                  </div>
                </div>

                <div style={{ marginTop: 10, padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                  <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 6 }}>What's included</div>
                  <div style={{ color: "#1f2a44", lineHeight: 1.75 }}>
                    <div><strong>Other:</strong> Luxury A/C comfortable car with a professional chauffeur.</div>
                    <div>* Mineral water.</div>
                    <div>* Toll tax</div>
                    <div>* Parking & state tax of UP, RAJASTHAN, HARAYANA.</div>
                    <div>* all the other applicable taxes.</div>
                    <div>* Pick up and Drop at Airport.</div>
                    <div>* Driver fees and allowance.</div>
                    <div>* Wi-Fi in Car.</div>
                  </div>
                </div>

                {paypalNotice ? (
                  <div style={{ marginTop: 10, padding: 10, borderRadius: 10, border: "1px solid #d9e8ff", background: "#fff", color: "#274153" }}>
                    {paypalNotice}
                  </div>
                ) : null}
                {paypalError ? (
                  <div style={{ marginTop: 10, padding: 10, borderRadius: 10, border: "1px solid #ffd1d1", background: "#fff5f5", color: "crimson" }}>
                    {paypalError}
                  </div>
                ) : null}
              </div>
            </div>

            <div style={{ marginTop: 10, padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
              <h3 style={{ margin: "0 0 6px 0", color: "#0d366e" }}>Your Local Ola/Uber — in Budget (Private Car)</h3>
              <p style={{ margin: 0, color: "#274153", lineHeight: 1.7 }}>
                If you want an Ola/Uber-like experience but prefer a <strong>clean private car</strong> with direct coordination, this booking form is for you.
                We focus on a clean car, polite behavior, and a comfortable ride for Lucknow airport pickup/drop and city/outstation travel.
              </p>
              <ul style={{ margin: "10px 0 0 18px", color: "#1f2a44", lineHeight: 1.7 }}>
                <li><strong>Budget-friendly:</strong> practical pricing based on route, timing, and trip type</li>
                <li><strong>Clean experience:</strong> tidy car, courteous behavior, and smooth coordination</li>
                <li><strong>Family & business travel:</strong> airport drops, meetings, weddings, and tours</li>
                <li><strong>Lucknow + Uttar Pradesh:</strong> local areas + outstation routes (Ayodhya, Kanpur, Varanasi, Prayagraj)</li>
              </ul>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 14 }}>
              {travelGalleryItems.map((item) => (
                <img
                  key={item.src}
                  src={item.src}
                  alt={item.alt}
                  style={{
                    width: "100%",
                    height: 120,
                    objectFit: "cover",
                    borderRadius: 12,
                    boxShadow: "0 10px 22px rgba(0,0,0,0.12)",
                  }}
                />
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div id="ride-form" style={{ width: "100%", padding: 14, border: "1px solid #d9e8ff", borderRadius: 12, background: "#f4f8ff" }}>
                <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Book a Ride</h2>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                  {rideTypes.map((t) => {
                    const active = form.tripType === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, tripType: t.value }))}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 999,
                          border: `1px solid ${active ? "#0d47a1" : "#d1d9de"}`,
                          background: active ? "#0d47a1" : "#fff",
                          color: active ? "#fff" : "#1f2a44",
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div>
                      <label htmlFor="enq-name" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Your Name*
                      </label>
                      <input
                        id="enq-name"
                        value={form.name}
                        onChange={updateField("name")}
                        placeholder="Full name"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                        autoComplete="name"
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-phone" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Mobile / WhatsApp*
                      </label>
                      <input
                        id="enq-phone"
                        value={form.phone}
                        onChange={updateField("phone")}
                        placeholder="e.g. +91 93xxxxxxx"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                        autoComplete="tel"
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div>
                      <label htmlFor="enq-vehicle" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Car / Vehicle
                      </label>
                      <select
                        id="enq-vehicle"
                        value={form.vehicle}
                        onChange={updateField("vehicle")}
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      >
                        {vehicleOptions.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                      <div style={{ fontSize: 12, color: "#4a6071", marginTop: 6 }}>
                        Toyota Glanza is my personal car. Partner cars depend on availability.
                      </div>
                    </div>
                    <div>
                      <label htmlFor="enq-email" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Email (optional)
                      </label>
                      <input
                        id="enq-email"
                        type="email"
                        value={form.email}
                        onChange={updateField("email")}
                        placeholder="you@example.com"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div>
                    <LocationInput
                      id="enq-pickup"
                      label="Pickup"
                      value={form.pickup}
                      onChange={(next) => setForm((prev) => ({ ...prev, pickup: next }))}
                      placeholder="Lucknow Airport (Amausi / LKO)"
                      quickPicks={LUCKNOW_QUICK_PICKS}
                      showUseMyLocation
                    />
                  </div>

                  <div>
                    <LocationInput
                      id="enq-drop"
                      label="Drop Location"
                      required
                      value={form.drop}
                      onChange={(next) => setForm((prev) => ({ ...prev, drop: next }))}
                      placeholder="Type your drop (e.g. Hazratganj / Gomti Nagar / Ayodhya / Varanasi)"
                      quickPicks={[...LUCKNOW_QUICK_PICKS, ...UP_QUICK_PICKS]}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                    <div>
                      <DateField
                        id="enq-date"
                        label="Date"
                        value={form.date}
                        onChange={(next) => setForm((prev) => ({ ...prev, date: next }))}
                        min={todayIso}
                        presets={[
                          { label: "Today", value: todayIso },
                          { label: "Tomorrow", value: tomorrowIso },
                        ]}
                      />
                    </div>
                    <div>
                      <TimeField
                        id="enq-time"
                        label="Time"
                        value={form.time}
                        onChange={(next) => setForm((prev) => ({ ...prev, time: next }))}
                        presets={timePresets}
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-passengers" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Passengers
                      </label>
                      <input
                        id="enq-passengers"
                        value={form.passengers}
                        onChange={updateField("passengers")}
                        placeholder="e.g. 2"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      />
                    </div>
                  </div>
<div style={{ marginBottom: 10 }}>
  <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "#1f2a44", cursor: "pointer" }}>
    <input
      type="checkbox"
      checked={form.muhurtaCheck}
      onChange={(e) => setForm((prev) => ({ ...prev, muhurtaCheck: e.target.checked }))}
      style={{ width: "18px", height: "18px" }}
    />
    Add a Jyotisha Muhurta check for auspicious travel timing (Free Add-on)
  </label>
  
                    {/* THIS IS THE MAGIC PART: It only shows if muhurtaCheck is true! */}
                    {form.muhurtaCheck && (
                      <div style={{ marginTop: 12, padding: 14, border: "1px dashed #0d47a1", borderRadius: 10, background: "#f4f8ff" }}>
                        <p style={{ margin: "0 0 10px 0", fontSize: 14, color: "#274153" }}>
                          To calculate the safest and most auspicious travel window, please share your birth details:
                        </p>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                          <DateField
                            id="enq-dob"
                            label="DOB"
                            value={form.dob}
                            onChange={(next) => setForm((prev) => ({ ...prev, dob: next }))}
                            max={todayIso}
                            compact
                          />
                          <TimeField
                            id="enq-tob"
                            label="Birth Time"
                            value={form.tob}
                            onChange={(next) => setForm((prev) => ({ ...prev, tob: next }))}
                            compact
                          />
                          <LocationInput
                            id="enq-birth-city"
                            label="Birth City"
                            value={form.pob}
                            onChange={(next) => setForm((prev) => ({ ...prev, pob: next }))}
                            placeholder="Type birth city (e.g. Lucknow, Kanpur, Delhi)"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <div>
                    <label htmlFor="enq-message" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Notes (optional)
                    </label>
                    <textarea
                      id="enq-message"
                      value={form.message}
                      onChange={updateField("message")}
                      placeholder="Flight time, hotel name, luggage, return trip, etc."
                      rows={3}
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                    />
                  </div>

                  {error ? (
                    <div
                      style={{
                        background: "#fff3f3",
                        border: "1px solid #ffd2d2",
                        color: "#7a0b0b",
                        padding: 10,
                        borderRadius: 10,
                      }}
                    >
                      {error}
                    </div>
                  ) : null}
                  {notice ? (
                    <div
                      style={{
                        background: "#f0fff4",
                        border: "1px solid #c8f0d4",
                        color: "#14532d",
                        padding: 10,
                        borderRadius: 10,
                      }}
                    >
                      {notice}
                    </div>
                  ) : null}

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        padding: "10px 14px",
                        borderRadius: 10,
                        border: "1px solid #0d47a1",
                        background: submitting ? "#d9e8ff" : "#0d47a1",
                        color: submitting ? "#0d47a1" : "#fff",
                        fontWeight: 800,
                        cursor: submitting ? "not-allowed" : "pointer",
                      }}
                    >
                      {submitting ? "Sending…" : "Book Now (Send Enquiry)"}
                    </button>
                    <a
                      href={whatsappBookingHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                    >
                      WhatsApp Booking
                    </a>
                    <a href={smsBookingHref} style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>
                      SMS Booking
                    </a>
                  </div>
                </form>
              </div>

              <div style={{ width: "100%", padding: 14, border: "1px solid #d1d9de", borderRadius: 12, background: "#fff" }}>
                <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Key Person</h2>
                <p style={{ margin: 0, color: "#1f2a44", lineHeight: 1.6 }}>
                  <strong>Himanshu Tiwari</strong> (Lucknow)
                  <br />
                  <strong>Mobile / WhatsApp:</strong>{" "}
                  <a
                    href={WHATSAPP_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline" }}
                  >
                    {DISPLAY_PHONE}
                  </a>
                  <br />
                  <strong>SMS:</strong>{" "}
                  <a href={SMS_LINK} style={{ color: "#1976d2", textDecoration: "underline" }}>
                    {DISPLAY_PHONE}
                  </a>
                  <br />
                  <strong>Email:</strong>{" "}
                  <a href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2", textDecoration: "underline" }}>
                    himanshu@aheadterra.com
                  </a>
                </p>

                <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
                  {keyPersonGalleryItems.map((item) => (
                    <img
                      key={item.src}
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 12, boxShadow: "0 10px 22px rgba(0,0,0,0.12)" }}
                    />
                  ))}
                </div>

                <div style={{ marginTop: 12, color: "#274153", lineHeight: 1.6 }}>
                  <p style={{ margin: "0 0 8px 0" }}>
                    <strong>Fleet:</strong> Toyota Glanza (my car) + 2–3 cars available via partner agencies.
                  </p>
                  <p style={{ margin: 0, fontSize: 14, color: "#4a6071" }}>
                    Share your pickup, drop, date/time and passengers. I’ll confirm availability and price.
                  </p>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 18, padding: 14, border: "1px solid #d9e8ff", borderRadius: 12, background: "#f4f8ff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Popular Routes from Lucknow (LKO) — Uttar Pradesh</h2>
              <p style={{ margin: "0 0 10px 0", color: "#274153", lineHeight: 1.7 }}>
                Lucknow (Amausi / <strong>LKO</strong>) is one of the key travel hubs in Uttar Pradesh. If you’re landing at LKO,
                you can use a private car for quick city drops, family visits, or long outstation journeys across UP.
              </p>
              <ul style={{ marginLeft: 18, color: "#1f2a44", lineHeight: 1.7, marginTop: 0, marginBottom: 0 }}>
                <li><strong>Lucknow ↔ Naimisharanya (Neemsar / Nimsar):</strong> Sitapur Road spiritual trip, peaceful pilgrimage vibes</li>
                <li><strong>Lucknow ↔ Varanasi:</strong> temple / ghats visits, family travel, multi-day trips</li>
                <li><strong>Lucknow ↔ Kanpur:</strong> business travel, same-day meetings, station pickup/drop</li>
                <li><strong>Lucknow ↔ Gorakhpur:</strong> eastern UP travel, family routes, long drives</li>
                <li><strong>Lucknow ↔ Ayodhya:</strong> pilgrimage, Ram Mandir visits, day trip or overnight</li>
                <li><strong>Lucknow ↔ Prayagraj:</strong> sangam visits, events, student travel</li>
                <li><strong>Lucknow ↔ Chitrakoot:</strong> heritage + pilgrimage route, peaceful overnight plans</li>
                <li><strong>Lucknow ↔ Vindhyachal (Mirzapur):</strong> temple visit trip, can combine with Prayagraj/Varanasi</li>
                <li><strong>Lucknow ↔ Agra (Taj Mahal):</strong> Taj Mahal tour, Agra Fort (full-day / multi-day trip)</li>
                <li><strong>Lucknow ↔ Mathura / Vrindavan:</strong> Krishna temple circuit, family spiritual tour</li>
                <li><strong>Lucknow ↔ Delhi NCR:</strong> airport/hotel/business travel, comfortable long drive</li>
              </ul>
            </div>

            <div style={{ marginTop: 14, padding: 14, border: "1px solid #d1d9de", borderRadius: 12, background: "#fff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Local Lucknow Coverage (Quick Drops)</h2>
              <p style={{ margin: "0 0 10px 0", color: "#274153", lineHeight: 1.7 }}>
                Common areas: Hazratganj, Gomti Nagar, Charbagh Railway Station, Alambagh, Indira Nagar and nearby hotels.
                If you’re unsure, just type your location in the <strong>Drop Location</strong> box and I’ll confirm the route.
              </p>
              <ul style={{ marginLeft: 18, color: "#1f2a44", lineHeight: 1.7, marginTop: 0, marginBottom: 0 }}>
                <li><strong>Airport pickup:</strong> meet, luggage help, direct drop (hotel/home/office)</li>
                <li><strong>Airport drop:</strong> on-time drop for flights (early morning & late night available)</li>
                <li><strong>Local sightseeing:</strong> flexible stops + optional guide support</li>
                <li><strong>Outstation:</strong> comfortable long-journey travel (single day or multi-day)</li>
              </ul>
            </div>

            <div style={{ marginTop: 14, padding: 14, border: "1px solid #d9e8ff", borderRadius: 12, background: "#f4f8ff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>How to Book (Ola/Uber Style — but Private Car)</h2>
              <p style={{ margin: "0 0 10px 0", color: "#274153", lineHeight: 1.7 }}>
                This website works like an app-style booking flow: you share your pickup and drop, select a car, and then I confirm the driver & price.
                It’s a <strong>private ride</strong> (Toyota Glanza + partner cars), so you get direct coordination on WhatsApp and faster confirmations.
              </p>
              <ol style={{ marginLeft: 18, color: "#1f2a44", lineHeight: 1.7, marginTop: 0, marginBottom: 0 }}>
                <li><strong>Select trip type:</strong> Airport / Local / Outstation / Corporate</li>
                <li><strong>Choose vehicle:</strong> Toyota Glanza (my car) or partner Sedan/SUV</li>
                <li><strong>Enter details:</strong> pickup, drop, date/time, passengers (optional)</li>
                <li><strong>Submit Enquiry:</strong> I’ll reply on WhatsApp/call with availability</li>
                <li><strong>Confirm & ride:</strong> driver details + meeting point shared for LKO pickup</li>
              </ol>
              <p style={{ margin: "10px 0 0 0", fontSize: 14, color: "#4a6071", lineHeight: 1.7 }}>
                For outstation routes like <strong>Lucknow to Varanasi</strong>, <strong>Lucknow to Kanpur</strong>, <strong>Lucknow to Gorakhpur</strong> and
                <strong> Lucknow to Ayodhya</strong>, pricing depends on distance, tolls, waiting time and trip duration.
              </p>
            </div>

            <div style={{ marginTop: 14, padding: 14, border: "1px solid #d1d9de", borderRadius: 12, background: "#fff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>FAQ — Lucknow Airport Taxi & Outstation Car</h2>

              <div style={{ color: "#274153", lineHeight: 1.7 }}>
                <p style={{ margin: "0 0 10px 0" }}>
                  <strong>Q: Is this a taxi at Lucknow Airport (Amausi / LKO)?</strong>
                  <br />
                  A: It’s a <strong>pre-booked private car</strong>. You share your landing time and pickup point, and I confirm the car/driver and meeting details.
                </p>
                <p style={{ margin: "0 0 10px 0" }}>
                  <strong>Q: Can you do late-night / early-morning drops?</strong>
                  <br />
                  A: Yes, depending on availability. Mention your flight time and I’ll confirm.
                </p>
                <p style={{ margin: "0 0 10px 0" }}>
                  <strong>Q: What details should I enter for fastest confirmation?</strong>
                  <br />
                  A: Pickup, drop, date/time, passengers, and luggage. For airport pickup, also share flight number (optional).
                </p>
                <p style={{ margin: "0 0 10px 0" }}>
                  <strong>Q: Do you cover outstation routes across Uttar Pradesh?</strong>
                  <br />
                  A: Yes — common routes include Lucknow ↔ Varanasi, Kanpur, Gorakhpur, Ayodhya and Prayagraj. Multi-day trips are also possible.
                </p>
                <p style={{ margin: 0 }}>
                  <strong>Q: Can I book a private guide with a private car?</strong>
                  <br />
                  A: Yes. For local sightseeing or family travel, you can request guide support (optional) while booking.
                </p>
              </div>
            </div>

            <div style={{ marginTop: 14, padding: 14, border: "1px solid #d9e8ff", borderRadius: 12, background: "#f4f8ff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Uttar Pradesh Tours & North India Tourist Places from Lucknow</h2>
              <p style={{ margin: "0 0 10px 0", color: "#274153", lineHeight: 1.7 }}>
                If you search for <strong>Lucknow tour travel</strong>, <strong>Ayodhya tour</strong>, <strong>Uttar Pradesh travel</strong> or
                <strong> Taj Mahal Agra</strong>, you can book a private car directly from this page. I provide airport pickup/drop (LKO), local Lucknow sightseeing,
                and comfortable outstation tours with a clean car and professional coordination.
              </p>
              <ul style={{ marginLeft: 18, color: "#1f2a44", lineHeight: 1.7, marginTop: 0, marginBottom: 0 }}>
                <li><strong>Lucknow ↔ Ayodhya:</strong> Ram Mandir, darshan, day trip / overnight</li>
                <li><strong>Lucknow ↔ Varanasi:</strong> Kashi Vishwanath, ghats, family pilgrimage travel</li>
                <li><strong>Lucknow ↔ Prayagraj:</strong> Sangam visit, events, student travel</li>
                <li><strong>Lucknow ↔ Gorakhpur:</strong> eastern UP routes, family travel, long drives</li>
                <li><strong>Lucknow ↔ Kanpur:</strong> meetings, station pickup/drop, same-day business trips</li>
                <li><strong>Lucknow ↔ Agra (Taj Mahal):</strong> Taj Mahal tour, Agra Fort (plan as a full-day or multi-day trip)</li>
                <li><strong>Lucknow ↔ Mathura / Vrindavan:</strong> Krishna temple circuit (custom stops)</li>
                <li><strong>Lucknow ↔ Delhi NCR:</strong> airport / hotel / business travel (custom itinerary)</li>
              </ul>
              <p style={{ margin: "10px 0 0 0", fontSize: 14, color: "#4a6071", lineHeight: 1.7 }}>
                For multi-day tours, you can share your plan and I’ll help you finalize the route, pickup time, and vehicle type.
              </p>
            </div>

            <div style={{ marginTop: 14, padding: 14, border: "1px solid #d1d9de", borderRadius: 12, background: "#fff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Service Quality (5-Star Experience Focus)</h2>
              <p style={{ margin: "0 0 10px 0", color: "#274153", lineHeight: 1.7 }}>
                I aim to deliver a <strong>5-star experience</strong> for every ride — clean car, polite behavior, safe driving, and on-time coordination.
                Share your trip details, and I’ll confirm the best option from my Toyota Glanza or partner cars.
              </p>
              <ul style={{ marginLeft: 18, color: "#1f2a44", lineHeight: 1.7, marginTop: 0, marginBottom: 0 }}>
                <li><strong>On-time pickup:</strong> airport, station, hotel, or home pickup with clear meeting instructions</li>
                <li><strong>Clean & comfortable:</strong> AC ride, luggage space, smooth driving</li>
                <li><strong>Flexible itinerary:</strong> stops for food, washroom, temple visits, sightseeing</li>
                <li><strong>Transparent coordination:</strong> WhatsApp updates, route confirmation, and availability checks</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
