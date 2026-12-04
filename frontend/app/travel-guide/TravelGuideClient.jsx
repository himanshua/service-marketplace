"use client";

import { useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";

export default function TravelGuideClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fromCountry, setFromCountry] = useState("India");
  const [fromCity, setFromCity] = useState("");
  const [targetCities, setTargetCities] = useState("Lucknow, Ayodhya, Nainital");
  const [travelDate, setTravelDate] = useState("");
  const [travelers, setTravelers] = useState("2");
  const [needs, setNeeds] = useState("Car + itinerary");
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
    const cleanCountry = String(fromCountry || "").trim();
    const cleanFromCity = String(fromCity || "").trim();
    const cleanTargetCities = String(targetCities || "").trim();
    const cleanTravelDate = String(travelDate || "").trim();
    const cleanTravelers = String(travelers || "").trim();
    const cleanNeeds = String(needs || "").trim();
    const cleanMessage = String(message || "").trim();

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
    if (!cleanTargetCities || cleanTargetCities.length < 3) {
      setError("Please enter at least one city for your visit.");
      return;
    }

    setSubmitting(true);
    try {
      const leadMessage = [
        `Traveler origin country: ${cleanCountry || "Not provided"}`,
        `Traveler origin city: ${cleanFromCity || "Not provided"}`,
        `Cities to visit: ${cleanTargetCities}`,
        `Tentative date: ${cleanTravelDate || "Not provided"}`,
        `Travelers count: ${cleanTravelers || "Not provided"}`,
        `Support needed: ${cleanNeeds || "Not provided"}`,
        `Phone/WhatsApp: ${cleanPhone || "Not provided"}`,
        cleanMessage ? `Extra details: ${cleanMessage}` : "Extra details: Not provided",
      ].join("\n");

      const res = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType: "travel-guide",
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          message: leadMessage,
          sourceUrl: typeof window !== "undefined" ? window.location.href : "https://travel.aheadterra.com/travel-guide",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Unable to submit right now. Please try again.");
        return;
      }

      setNotice(data?.message || "Thanks! We received your itinerary request.");
      setName("");
      setEmail("");
      setPhone("");
      setFromCountry("India");
      setFromCity("");
      setTargetCities("Lucknow, Ayodhya, Nainital");
      setTravelDate("");
      setTravelers("2");
      setNeeds("Car + itinerary");
      setMessage("");
    } catch (err) {
      console.error("Travel guide enquiry failed", err);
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
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Traveling from country</span>
          <select
            value={fromCountry}
            onChange={(e) => setFromCountry(e.target.value)}
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          >
            <option>India</option>
            <option>United States</option>
            <option>United Kingdom</option>
            <option>Australia</option>
            <option>UAE</option>
            <option>Other</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Traveling from city</span>
          <input
            type="text"
            value={fromCity}
            onChange={(e) => setFromCity(e.target.value)}
            placeholder="Any city: Delhi, Mumbai, London, Kathmandu..."
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Cities to visit</span>
          <input
            type="text"
            value={targetCities}
            onChange={(e) => setTargetCities(e.target.value)}
            placeholder="Lucknow, Kanpur, Ayodhya, Varanasi, Agra, Nainital, Kathmandu"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Tentative travel date</span>
          <input
            type="text"
            value={travelDate}
            onChange={(e) => setTravelDate(e.target.value)}
            placeholder="May 2026"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Travelers</span>
          <input
            type="number"
            min="1"
            value={travelers}
            onChange={(e) => setTravelers(e.target.value)}
            placeholder="2"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Support needed</span>
          <select
            value={needs}
            onChange={(e) => setNeeds(e.target.value)}
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd6e2", outline: "none" }}
          >
            <option>Car + itinerary</option>
            <option>Car only</option>
            <option>Hotels + itinerary</option>
            <option>Complete package (car + hotels + itinerary)</option>
            <option>Custom</option>
          </select>
        </label>
      </div>

      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontWeight: 800, color: "#1f2a44" }}>Extra details</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          placeholder="Flight/train arrival, family details, Taj Mahal plan, Nainital/Kathmandu extension, preferred verified cab/SUV or family-safe hotel, etc."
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
        {submitting ? "Sending to travel desk..." : "Get travel plan on WhatsApp"}
      </button>

      <div style={{ color: "#4a6071", fontSize: 13, lineHeight: 1.55 }}>
        Typical response time: within 10-30 minutes on WhatsApp. No spam, no sharing of your details.
      </div>
    </form>
  );
}
