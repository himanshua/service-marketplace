"use client";
import { useEffect, useState, useRef } from "react";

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

export default function VisitorWidget() {
  const [visitors, setVisitors] = useState([]);
  const [visible, setVisible] = useState(true);
  const [pos, setPos] = useState({ x: 24, y: 24 }); // x = left, y = top
  const [dragging, setDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  useEffect(() => {
  setPos({ x: window.innerWidth / 1.7, y: 24 });
}, []);
  useEffect(() => {
    let mounted = true;
    fetch("/api/visitors")
      .then((res) => res.json())
      .then(async (data) => {
        const list = data.visitors || [];
        if (!mounted) return;
        setVisitors(list);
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
  }, []);

  useEffect(() => {
    const update = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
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
    // Constrain to viewport
    let newX = Math.max(0, Math.min(window.innerWidth - 260, clientX - dragOffset.current.x));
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

  function getLocationString(visit) {
    try {
      const postal = (visit.postal || "").toString();
      const lat = typeof visit.latitude === "number" ? visit.latitude : parseFloat(visit.latitude);
      const lon = typeof visit.longitude === "number" ? visit.longitude : parseFloat(visit.longitude);
      const latlon = Number.isFinite(lat) && Number.isFinite(lon) ? `${lat.toFixed(3)}:${lon.toFixed(3)}` : "";
      // Prefer explicit city, then enriched locality (from postal), then postal/latlon
      const parts = [];
      if (visit.city) parts.push(visit.city);
      else if (visit._locality) parts.push(visit._locality);
      else if (postal) parts.push(postal);
      else if (latlon) parts.push(latlon);
      if (visit.region) parts.push(visit.region);
      if (visit.country) parts.push(visit.country);
      return parts.filter(Boolean).join(", ") || "Unknown Region";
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
      // Show locality if it's different from city
      if (locality && locality !== visit.city) {
        parts.push(postal ? `${locality} (${postal})` : locality);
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

  async function fetchLocality(postal, countryCode) {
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
      const place = (json.places && json.places[0] && (json.places[0]['place name'] || json.places[0]['place'])) || "";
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
      const cc = v.countryCode || "";
      if (!v.city && postal) {
        combos.set(`${cc}::${postal}`, { postal, cc });
      }
    });
    if (combos.size === 0) return;
    const promises = Array.from(combos.values()).map(({ postal, cc }) => fetchLocality(postal, cc).then((loc) => ({ postal, cc, loc })));
    const results = await Promise.all(promises);
    const map = new Map(results.map((r) => [`${r.cc}::${r.postal}`, r.loc]));
    setVisitors((prev) => prev.map((v) => {
      const key = `${v.countryCode || ""}::${(v.postal || "").toString()}`;
      if (!v.city && map.has(key) && map.get(key)) {
        return { ...v, _locality: map.get(key) };
      }
      return v;
    }));
  }

  if (!visible) return null;

  const list = visitors.length
    ? visitors
    : [{ _id: "placeholder", country: "— No visitors yet —", city: "Check back soon", region: "", createdAt: null, countryCode: "" }];

  // Calculate reduced top and maxHeight
  const reducedTop = pos.y + (viewport.height ? viewport.height * 0.10 : 0);
  const reducedMaxHeight = viewport.height ? viewport.height * 0.80 - 38 : undefined;

  return (
    <aside
      style={{
        position: "fixed",
        left: pos.x,
        top: reducedTop,
        width: "min(156px, calc(60vw - 32px))", // 260px * 0.6 = 156px (40% less)
        maxHeight: reducedMaxHeight,
        overflowY: "auto",
        padding: "13px 14px 14px",
        borderRadius: 16,
        background: "#fff",
        boxShadow: "0 18px 40px rgba(0,0,0,0.15)",
        zIndex: 2000,
        cursor: dragging ? "grabbing" : "grab",
        userSelect: dragging ? "none" : "auto",
      }}
      onMouseDown={onDragStart}
      onTouchStart={onDragStart}
      aria-label="Drag visitor widget"
    >
      <button
        onClick={() => setVisible(false)}
        aria-label="Close visitor widget"
        style={{
          position: "absolute",
          top: 8,
          right: 10,
          border: "none",
          background: "transparent",
          fontSize: 16,
          cursor: "pointer",
          color: "#7a8797",
        }}
      >
        ×
      </button>
      <h4 style={{ margin: "0 0 12px", color: "#0c3c7a", fontSize: 15 }}>Recent visitors</h4>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {list.map((visit) => (
          <li key={visit._id} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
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
              <div style={{ fontWeight: 600, fontSize: 12 }}>{visit.city || visit._locality || "Unknown City"}</div>
              <div style={{ fontSize: 10, color: "#6b7483" }}>
                {getSecondaryLocationString(visit)}
              </div>
              <div style={{ fontSize: 9, color: "#9da5b4", marginTop: 2 }}>{formatUTC(visit.createdAt)}</div>
            </div>
          </li>
        ))}
      </ul>
      <button
        onClick={() => setVisible(false)}
        style={{
          marginTop: 8,
          width: "100%",
          border: "1px solid #ccd3dd",
          borderRadius: 8,
          padding: "6px 0",
          background: "#f5f7fb",
          color: "#41506a",
          fontWeight: 600,
          cursor: "pointer",
          fontSize: 13,
        }}
      >
        Close
      </button>
    </aside>
  );
}