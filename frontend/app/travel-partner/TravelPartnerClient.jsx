"use client";

import { useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";

export default function TravelPartnerClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessType, setBusinessType] = useState("Cab operator");
  const [city, setCity] = useState("Lucknow");
  const [message, setMessage] = useState("");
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
    const cleanCity = String(city || "").trim();
    const cleanType = String(businessType || "").trim();
    const cleanMessage = String(message || "").trim();

    if (!cleanName || cleanName.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(cleanEmail)) {
      setError("Please enter a valid email or leave it blank.");
      return;
    }
    if (!cleanPhone || cleanPhone.length < 8) {
      setError("Please enter a valid phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const leadMessage = [
        `Business type: ${cleanType}`,
        `City: ${cleanCity}`,
        cleanMessage ? `Details: ${cleanMessage}` : "Details: Not provided",
      ].join("\n");

      const res = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType: "travel-partner",
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          message: leadMessage,
          sourceUrl: typeof window !== "undefined" ? window.location.href : "https://travel.aheadterra.com/travel-partner",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Unable to submit right now. Please try again.");
        return;
      }

      setNotice(data?.message || "Thanks! Your partner request has been submitted.");
      setName("");
      setEmail("");
      setPhone("");
      setBusinessType("Cab operator");
      setCity("Lucknow");
      setMessage("");
    } catch (err) {
      console.error("Travel partner enquiry failed", err);
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ marginTop: 14, display: "grid", gap: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Your name</span>
          <input
            type="text"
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Phone / WhatsApp</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91..."
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Business type</span>
          <select
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value)}
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          >
            <option>Cab operator</option>
            <option>Hotel / Homestay</option>
            <option>Local Guide</option>
            <option>Tour Organizer</option>
            <option>Other</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Primary city</span>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Lucknow"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>
      </div>

      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontWeight: 800, color: "#1f2a44" }}>Anything else we should know?</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          placeholder="Fleet size, room inventory, routes, preferred call time, etc."
          style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none", resize: "vertical" }}
        />
      </label>

      {error ? (
        <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ffb4b4", background: "#fff5f5", color: "#8a1f1f" }}>
          {error}
        </div>
      ) : null}
      {notice ? (
        <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #b7e4c7", background: "#e7f7ef", color: "#1b4332" }}>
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
        {submitting ? "Sending request..." : "Get partner onboarding call"}
      </button>

      <div style={{ color: "#4a6071", fontSize: 13, lineHeight: 1.55 }}>
        Typical response time: within 10-30 minutes on WhatsApp. No spam, no sharing of your details.
      </div>
    </form>
  );
}
