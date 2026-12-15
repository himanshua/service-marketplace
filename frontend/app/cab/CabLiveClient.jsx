"use client";

import "../globals.css";
import "leaflet/dist/leaflet.css";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HomeRow } from "../components/HomeRow";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";

const WHATSAPP_NUMBER = "919336254564";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hello Himanshu, I need a Lucknow cab for local or outstation travel. Please share availability, route options and the actual cost before booking.")}`;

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

function formatCabLocationLine(place) {
  if (!place) return "";
  const raw = [place.locality, place.city, place.state, place.postcode, place.country]
    .map((x) => String(x || "").trim())
    .filter(Boolean);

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
  if (/^[A-Z0-9]{3,8}\+[A-Z0-9]{2,8}\b/i.test(display)) {
    const idx = display.indexOf(",");
    return idx === -1 ? display : display.slice(idx + 1).trim();
  }
  return display;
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

export default function CabLiveClient() {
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
        } catch {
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
      const id = navigator.geolocation.watchPosition(onSuccess, onError, {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 20000,
      });
      watchIdRef.current = id;

      try {
        if (typeof navigator !== "undefined" && navigator.wakeLock?.request) {
          wakeLockRef.current = await navigator.wakeLock.request("screen");
        }
      } catch {
        setWakeLockError("Tip: keep screen ON for live updates (phone may pause GPS in background)." );
      }

      const tick = () => {
        try {
          navigator.geolocation.getCurrentPosition(onSuccess, onError, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
        } catch (err) {
          console.error("getCurrentPosition failed", err);
        }
      };
      tick();
      sendTimerRef.current = setInterval(tick, 30000);

      setDriverShareNotice("Waiting for GPS…");
    } catch (err) {
      console.error("watchPosition failed", err);
      setDriverShareError("Unable to start GPS sharing.");
      setDriverSharing(false);
    }
  }

  useEffect(() => {
    const handler = async () => {
      if (!driverSharing) return;
      try {
        if (!wakeLockRef.current && typeof navigator !== "undefined" && navigator.wakeLock?.request) {
          wakeLockRef.current = await navigator.wakeLock.request("screen");
        }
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

  return (
    <main style={{ minHeight: "100vh", background: "#f6f7f9" }}>
      <section data-cms-section="hero" className="home-container" style={{ paddingTop: 18, paddingBottom: 18 }}>
        <div style={{ width: "100%", borderRadius: 16, background: "linear-gradient(135deg, #0d47a1, #087f8c)", color: "#fff", padding: 24, boxShadow: "0 14px 30px rgba(15,23,42,.14)" }}>
          <p style={{ margin: "0 0 6px", color: "#bae6fd", fontWeight: 900, textTransform: "uppercase", letterSpacing: ".08em" }}>Lucknow local and outstation travel</p>
          <h1 data-cms-field="title" style={{ margin: 0, fontSize: "clamp(30px,5vw,48px)", lineHeight: 1.05 }}>Lucknow Cab &amp; Outstation Travel</h1>
          <p data-cms-field="subtitle" style={{ maxWidth: 760, margin: "12px 0 16px", lineHeight: 1.7, color: "#f8fafc" }}>Request local rides, airport pickup or drop, and commercial outstation cab support for Kanpur, Ayodhya, Varanasi, Agra and Prayagraj. Confirm availability, route and actual cost directly on WhatsApp.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" style={{ minHeight: 48, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 999, background: "#16a34a", color: "#fff", padding: "11px 18px", fontWeight: 900, textDecoration: "none" }}>Request Cab on WhatsApp</a>
            <Link href="/travel-home" style={{ minHeight: 48, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 999, border: "1px solid rgba(255,255,255,.8)", background: "rgba(255,255,255,.96)", color: "#0d47a1", padding: "11px 18px", fontWeight: 900, textDecoration: "none" }}>Plan a Complete Trip</Link>
          </div>
        </div>

        <div data-cms-section="services" data-cms-repeatable="services" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12, marginTop: 12 }}>
          {["Lucknow airport pickup and drop", "Local rides in Lucknow", "Kanpur, Ayodhya and Prayagraj routes", "Varanasi and Agra outstation travel"].map((service) => (
            <div key={service} style={{ border: "1px solid #dbe4ef", borderRadius: 12, background: "#fff", padding: 14, color: "#17324f", fontWeight: 900 }}>{service}</div>
          ))}
        </div>

        <nav data-cms-repeatable="navigation" aria-label="Travel links" style={{ width: "100%", display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
          <Link href="/destinations" style={{ color: "#0d47a1", fontWeight: 900 }}>Explore Destinations</Link>
          <Link href="/destinations/india/lucknow" style={{ color: "#0d47a1", fontWeight: 900 }}>Lucknow Guide</Link>
          <Link href="/destinations/india/ayodhya" style={{ color: "#0d47a1", fontWeight: 900 }}>Ayodhya</Link>
          <Link href="/destinations/india/varanasi" style={{ color: "#0d47a1", fontWeight: 900 }}>Varanasi</Link>
          <Link href="/destinations/india/agra" style={{ color: "#0d47a1", fontWeight: 900 }}>Agra</Link>
        </nav>
      </section>

      <section className="home-container" style={{ paddingTop: 14, paddingBottom: 24 }}>
        <HomeRow
          label="Live Cab Location"
          imgSrc="/images/travel13.jpeg"
          imgAlt="Lucknow cab and live location map"
          leftColWidth={320}
        >
          <div style={{ padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
            <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 8 }}>Your Live Cab Location (Track &amp; Book)</div>
            <p style={{ margin: 0, color: "#274153" }}>You can check my cab’s latest location and then book me on WhatsApp/call.</p>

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

                  {distanceToCabMeters !== null ? (
                    <div style={{ marginTop: 6, color: "#4a6071", fontSize: 13 }}>
                      <strong>ETA (approx):</strong> {formatEtaFromDistance(distanceToCabMeters, 25) || "—"}
                    </div>
                  ) : null}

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
                      {wakeLockError ? <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071" }}>{wakeLockError}</div> : null}
                    </div>
                  ) : null}

                  <div style={{ fontSize: 12, color: "#4a6071" }}>
                    Note: Your phone must keep this page open and location permission allowed. Some mobiles pause GPS in background.
                  </div>
                </div>
              ) : null}
            </div>

            <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px dashed #d1d9de" }}>
              <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 6 }}>Your car (Lucknow) — outstation & nearby cities</div>
              <div style={{ fontSize: 13, color: "#274153", lineHeight: 1.6 }}>
                Track your car live location and book on WhatsApp. Lucknow outstation car and nearby cities travel.
              </div>
              <div style={{ marginTop: 6, fontSize: 13, color: "#274153", lineHeight: 1.6 }}>
                Routes: Lucknow ↔ Kanpur • Ayodhya • Varanasi • Agra • Prayagraj (airport pickup/drop and local rides).
              </div>
            </div>
          </div>
        </HomeRow>
      </section>
    </main>
  );
}
