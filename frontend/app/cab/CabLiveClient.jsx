"use client";

import "../globals.css";
import React, { useEffect, useMemo, useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const WHATSAPP_NUMBER = "919336254564";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;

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

function googleMapsOpenUrl(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return "";
  return `https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`;
}

function googleMapsDriverModeUrl({ originLat, originLng, destLat, destLng }) {
  const oLat = Number(originLat);
  const oLng = Number(originLng);
  const dLat = Number(destLat);
  const dLng = Number(destLng);
  if (!Number.isFinite(dLat) || !Number.isFinite(dLng)) return "";

  const params = new URLSearchParams({ api: "1", destination: `${dLat},${dLng}`, travelmode: "driving" });
  if (Number.isFinite(oLat) && Number.isFinite(oLng)) params.set("origin", `${oLat},${oLng}`);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export default function CabLiveClient() {
  const [cabLocation, setCabLocation] = useState(null);
  const [cabLocationError, setCabLocationError] = useState("");
  const [cabPlace, setCabPlace] = useState(null);
  const [cabPlaceError, setCabPlaceError] = useState("");

  const [leafletStatus, setLeafletStatus] = useState("loading");

  const [customerGeo, setCustomerGeo] = useState(null);
  const [customerGeoError, setCustomerGeoError] = useState("");
  const [distanceToCabMeters, setDistanceToCabMeters] = useState(null);
  const [distanceComputedAt, setDistanceComputedAt] = useState(0);

  const mapElRef = useRef(null);
  const leafletRef = useRef(null);
  const mapRef = useRef(null);
  const cabMarkerRef = useRef(null);
  const youMarkerRef = useRef(null);
  const lineRef = useRef(null);

  const openMapUrl = useMemo(() => {
    return googleMapsOpenUrl(cabLocation?.lat, cabLocation?.lng);
  }, [cabLocation?.lat, cabLocation?.lng]);

  const driverModeUrl = useMemo(() => {
    return googleMapsDriverModeUrl({
      originLat: customerGeo?.lat,
      originLng: customerGeo?.lng,
      destLat: cabLocation?.lat,
      destLng: cabLocation?.lng,
    });
  }, [customerGeo?.lat, customerGeo?.lng, cabLocation?.lat, cabLocation?.lng]);

  useEffect(() => {
    let cancelled = false;

    async function ensureLeaflet() {
      try {
        if (leafletRef.current) return;
        const mod = await import("leaflet");
        if (cancelled) return;
        leafletRef.current = mod.default || mod;
        setLeafletStatus("ready");
      } catch {
        // If Leaflet fails to load for some reason, the rest of the page still works.
        if (!cancelled) setLeafletStatus("failed");
      }
    }

    ensureLeaflet();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (leafletStatus !== "ready") return;
    const L = leafletRef.current;
    if (!L) return;
    if (!mapElRef.current) return;
    if (mapRef.current) return;

    const map = L.map(mapElRef.current, {
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);

    map.setView([26.8467, 80.9462], 12); // Lucknow (fallback)
    mapRef.current = map;

    return () => {
      try {
        map.remove();
      } catch {
        // ignore
      }
      mapRef.current = null;
      cabMarkerRef.current = null;
      youMarkerRef.current = null;
      lineRef.current = null;
    };
  }, [leafletStatus]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;

    const cabLat = Number(cabLocation?.lat);
    const cabLng = Number(cabLocation?.lng);
    const youLat = Number(customerGeo?.lat);
    const youLng = Number(customerGeo?.lng);

    const mkIcon = (label) =>
      L.divIcon({
        className: "",
        html: `
          <div style="
            padding:6px 10px;
            border-radius:999px;
            border:2px solid #0d47a1;
            background:#ffffff;
            color:#0d47a1;
            font-weight:900;
            font-size:12px;
            line-height:1;
            white-space:nowrap;
          ">${label}</div>
        `,
        iconSize: [72, 28],
        iconAnchor: [36, 14],
      });

    if (Number.isFinite(cabLat) && Number.isFinite(cabLng)) {
      if (!cabMarkerRef.current) {
        cabMarkerRef.current = L.marker([cabLat, cabLng], { icon: mkIcon("DRIVER") }).addTo(map);
      } else {
        cabMarkerRef.current.setLatLng([cabLat, cabLng]);
      }
    } else if (cabMarkerRef.current) {
      try {
        map.removeLayer(cabMarkerRef.current);
      } catch {
        // ignore
      }
      cabMarkerRef.current = null;
    }

    if (Number.isFinite(youLat) && Number.isFinite(youLng)) {
      if (!youMarkerRef.current) {
        youMarkerRef.current = L.marker([youLat, youLng], { icon: mkIcon("YOU") }).addTo(map);
      } else {
        youMarkerRef.current.setLatLng([youLat, youLng]);
      }
    } else if (youMarkerRef.current) {
      try {
        map.removeLayer(youMarkerRef.current);
      } catch {
        // ignore
      }
      youMarkerRef.current = null;
    }

    const hasCab = Number.isFinite(cabLat) && Number.isFinite(cabLng);
    const hasYou = Number.isFinite(youLat) && Number.isFinite(youLng);

    if (hasCab && hasYou) {
      const pts = [
        [youLat, youLng],
        [cabLat, cabLng],
      ];
      if (!lineRef.current) {
        lineRef.current = L.polyline(pts, { color: "#0d47a1", weight: 4, opacity: 0.7 }).addTo(map);
      } else {
        lineRef.current.setLatLngs(pts);
      }

      const bounds = L.latLngBounds(pts);
      map.fitBounds(bounds, { padding: [36, 36] });
    } else {
      if (lineRef.current) {
        try {
          map.removeLayer(lineRef.current);
        } catch {
          // ignore
        }
        lineRef.current = null;
      }

      if (hasCab) {
        map.setView([cabLat, cabLng], 15);
      }
    }
  }, [cabLocation?.lat, cabLocation?.lng, customerGeo?.lat, customerGeo?.lng]);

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

  return (
    <main style={{ minHeight: "100vh", background: "#f6f7f9" }}>
      <section style={{ padding: "16px 14px", background: "#fff", borderBottom: "1px solid #e5e7eb" }}>
        <div style={{ maxWidth: 980, margin: "0 auto" }}>
          <div style={{ fontWeight: 950, color: "#0d366e", fontSize: 18 }}>Your Live Cab Location (Track &amp; Book)</div>
          <div style={{ marginTop: 6, color: "#274153", lineHeight: 1.5 }}>
            You can check my cab’s latest location and then book me on WhatsApp/call.
          </div>
        </div>
      </section>

      <section style={{ padding: "14px", display: "grid", gap: 12 }}>
        <div style={{ maxWidth: 980, margin: "0 auto", width: "100%", display: "grid", gap: 12 }}>
          {cabLocation ? (
            <>
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: 14,
                  padding: 12,
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                  <div style={{ fontSize: 13, color: "#4a6071" }}>
                    Last update: <strong>{formatAge(cabLocation?.ageMs)}</strong>
                  </div>
                  <a
                    href={driverModeUrl || openMapUrl || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Driver mode (Navigate)
                  </a>
                  {openMapUrl ? (
                    <a
                      href={openMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                    >
                      Open map
                    </a>
                  ) : null}
                  <a
                    href={WHATSAPP_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Book on WhatsApp
                  </a>
                </div>

                <div style={{ fontSize: 13, color: "#274153", lineHeight: 1.5 }}>
                  <div>
                    <strong>Your cab Location:</strong>{" "}
                    {cabPlace ? formatCabLocationLine(cabPlace) : cabPlaceError || "Loading location name…"}
                  </div>

                  <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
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
                        padding: "8px 12px",
                        borderRadius: 12,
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

                  {customerGeoError ? <div style={{ marginTop: 6, fontSize: 12, color: "#7a0b0b" }}>{customerGeoError}</div> : null}

                  <div style={{ marginTop: 8, fontSize: 12, color: "#4a6071" }}>
                    GPS accuracy: {cabLocation?.accuracy ? `${Math.round(Number(cabLocation.accuracy))}m` : "—"}
                  </div>
                </div>
              </div>

              {cabLocation?.lat && cabLocation?.lng ? (
                <div
                  style={{
                    background: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: 14,
                    overflow: "hidden",
                  }}
                >
                  <div style={{ padding: 10, fontWeight: 900, color: "#1f2a44" }}>Live map</div>
                  <div style={{ width: "100%", height: 420, position: "relative" }} ref={mapElRef}>
                    {leafletStatus === "failed" ? (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          display: "grid",
                          placeItems: "center",
                          padding: 16,
                          color: "#4a6071",
                          textAlign: "center",
                        }}
                      >
                        Map unavailable right now. Use “Driver mode (Navigate)” to open Google Maps.
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div
                style={{
                  background: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: 14,
                  padding: 12,
                  color: "#4a6071",
                  lineHeight: 1.6,
                }}
              >
                <div style={{ fontWeight: 900, color: "#1f2a44" }}>Travel cities</div>
                <div style={{ marginTop: 6 }}>
                  Lucknow • Agra • Varanasi • Ayodhya • Prayagraj — private cab, outstation travel, hotel pickup.
                </div>
              </div>
            </>
          ) : (
            <div style={{ maxWidth: 980, margin: "0 auto", width: "100%" }}>
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: 14,
                  padding: 12,
                  color: "#4a6071",
                }}
              >
                {cabLocationError || "Cab location will appear here when driver sharing is ON."}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
