"use client";

import { useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";

export default function TravelHomeLeadClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [origin, setOrigin] = useState("");
  const [dropLocation, setDropLocation] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [whereToIndia, setWhereToIndia] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim();
    const cleanPhone = String(phone || "").trim();
    const cleanOrigin = String(origin || "").trim();
    const cleanDropLocation = String(dropLocation || "").trim();
    const cleanTravelDate = String(travelDate || "").trim();
    const cleanWhereToIndia = String(whereToIndia || "").trim();

    if (!cleanName || cleanName.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!cleanPhone || cleanPhone.length < 8) {
      setError("Please add a valid phone / WhatsApp number.");
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(cleanEmail)) {
      setError("Please enter a valid email or leave it blank.");
      return;
    }
    if (!cleanDropLocation || cleanDropLocation.length < 2) {
      setError("Please add your drop location.");
      return;
    }
    if (!cleanWhereToIndia || cleanWhereToIndia.length < 6) {
      setError("Please describe where in India you want to travel.");
      return;
    }

    setSubmitting(true);
    try {
      const message = [
        `Drop location: ${cleanDropLocation}`,
        `Where in India: ${cleanWhereToIndia}`,
        `Origin city/country: ${cleanOrigin || "Not provided"}`,
        `Tentative travel date: ${cleanTravelDate || "Not provided"}`,
        `Phone/WhatsApp: ${cleanPhone || "Not provided"}`,
      ].join("\n");

      const res = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType: "travel-home-route",
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          pickup: cleanOrigin,
          drop: cleanDropLocation,
          message,
          sourceUrl: (() => {
            try {
              if (typeof window === "undefined" || !window.location) {
                return "https://travel.aheadterra.com/";
              }
              return String(window.location.href || "https://travel.aheadterra.com/");
            } catch (_error) {
              return "https://travel.aheadterra.com/";
            }
          })(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Unable to submit right now. Please try again.");
        return;
      }

      setNotice(data?.message || "Thanks! Your travel request has been received.");
      setName("");
      setEmail("");
      setPhone("");
      setOrigin("");
      setDropLocation("");
      setTravelDate("");
      setWhereToIndia("");
    } catch (err) {
      console.error("Travel home lead failed", err);
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ marginTop: 14, display: "grid", gap: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Your name <small aria-label="required">*</small></span>
          <input
            type="text"
            required
            autoComplete="name"
            aria-required="true"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Email (optional)</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Phone / WhatsApp <small aria-label="required">*</small></span>
          <input
            type="tel"
            required
            autoComplete="tel"
            aria-required="true"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91..."
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Where are you coming from?</span>
          <input
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Delhi, Mumbai, London, Kathmandu..."
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Drop location <small aria-label="required">*</small></span>
          <input
            type="text"
            required
            aria-required="true"
            value={dropLocation}
            onChange={(e) => setDropLocation(e.target.value)}
            placeholder="Ayodhya, Agra, Nainital, Varanasi..."
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Tentative travel date</span>
          <input
            type="date"
            value={travelDate}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setTravelDate(e.target.value)}
            placeholder="January 2027"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>
      </div>

      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontWeight: 900, color: "#1f2a44", fontSize: 20 }}>Where in India do you want to go? <small aria-label="required" style={{ fontSize: 13 }}>*</small></span>
        <textarea
          required
          aria-required="true"
          value={whereToIndia}
          onChange={(e) => setWhereToIndia(e.target.value)}
          rows={7}
          placeholder="Tell me your cities and style: Lucknow, Ayodhya, Varanasi, Agra, Nainital, etc. Mention family size, budget level, and whether you need verified commercial AC cab/SUV or family-safe hotel support."
          style={{
            padding: "12px 14px",
            borderRadius: 12,
            border: "1px solid #b7c7d8",
            outline: "none",
            resize: "vertical",
            fontSize: 16,
            lineHeight: 1.6,
          }}
        />
      </label>

      {error ? (
        <div role="alert" style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ffb4b4", background: "#fff5f5", color: "#8a1f1f" }}>
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" aria-live="polite" style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #b7e4c7", background: "#e7f7ef", color: "#1b4332" }}>
          {notice}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        style={{
          width: "fit-content",
          padding: "12px 18px",
          borderRadius: 999,
          border: "1px solid #0d47a1",
          background: submitting ? "#0d47a1cc" : "#0d47a1",
          color: "#fff",
          fontWeight: 900,
          cursor: submitting ? "not-allowed" : "pointer",
        }}
      >
        {submitting ? "Sending to travel desk..." : "Send trip enquiry"}
      </button>

      <div style={{ color: "#4a6071", fontSize: 13, lineHeight: 1.55 }}>
        Typical response time: within 10-30 minutes on WhatsApp. Required fields are marked with *. No spam, no sharing of your details.
      </div>
    </form>
  );
}
