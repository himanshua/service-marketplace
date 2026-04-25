"use client";
// filepath: c:\Users\Dell\Documents\ServiceMarketplace\frontend\app\1\Page1Client.jsx
import "../globals.css";
import "../profile/profile.css";
import React, { useMemo, useState } from "react";
import { HomeRow } from "../components/HomeRow";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const WHATSAPP_NUMBER = "919336254564";
const DISPLAY_PHONE = "+91 9336254564";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;
const SMS_E164 = "+919336254564";
const SMS_LINK = `sms:${SMS_E164}`;

export default function Page1Client() {
  const officeLocation = "Lucknow, Uttar Pradesh, India";

  const [solarForm, setSolarForm] = useState({
    name: "",
    phone: "",
    email: "",
    siteAddress: "",
    budget: "",
    timeline: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const updateSolarField = (key) => (e) => {
    const value = e?.target?.value ?? "";
    setSolarForm((prev) => ({ ...prev, [key]: value }));
  };

  const sourceUrl = useMemo(() => {
    try {
      return typeof window !== "undefined" ? window.location.href : "https://astro.aheadterra.com/1";
    } catch {
      return "https://astro.aheadterra.com/1";
    }
  }, []);

  async function submitSolarEnquiry(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        enquiryType: "solar",
        name: String(solarForm.name || "").trim(),
        phone: String(solarForm.phone || "").trim(),
        email: String(solarForm.email || "").trim(),
        pickup: String(solarForm.siteAddress || "").trim(),
        drop: "Solar Panel Installation",
        budget: String(solarForm.budget || "").trim(),
        timeline: String(solarForm.timeline || "").trim(),
        message: String(solarForm.message || "").trim(),
        officeLocation,
        sourceUrl,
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
      setSolarForm({ name: "", phone: "", email: "", siteAddress: "", budget: "", timeline: "", message: "" });
    } catch (err) {
      console.error("Solar enquiry submit failed", err);
      setError("Unable to send your enquiry right now. Please WhatsApp me.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <section
          style={{
            display: "flex",
            flexWrap: "wrap",
            minHeight: 260,
            background: "#fff",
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
              justifyContent: "center",
            }}
          >
            <h2 style={{ color: "#d35400", margin: 0 }}>☀️ Sun (Surya)</h2>
            <p style={{ margin: 0, color: "#555" }}>Radiant life-force, confidence, royal authority.</p>
            <img
              src="/images/Sun.jpeg"
              alt="Sun Surya"
              style={{
                width: "100%",
                maxWidth: 320,
                height: 220,
                objectFit: "cover",
                borderRadius: 12,
                boxShadow: "0 12px 26px rgba(0,0,0,0.18)",
              }}
            />
          </div>
          <div
            className="home-content-col"
            style={{
              flex: "1 1 260px",
              padding: "24px 32px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <h3 style={{ marginBottom: 12 }}>Surya Shows the Center-Stage Role</h3>
            <p style={{ marginBottom: 12 }}>
              Wherever Surya sits in your chart, that arena becomes a spotlight—the place you are asked to lead with dignity,
              purpose, and unwavering self-belief. Surya rules the heartbeat of identity, granting visibility and the courage to
              take charge.
            </p>
            <ul style={{ paddingLeft: 20, lineHeight: 1.6 }}>
              <li>Highlights leadership themes in the house it occupies.</li>
              <li>Reveals how you command respect and radiate authority.</li>
              <li>Guides the “why” behind your drive to be seen and heard.</li>
            </ul>
          </div>
        </section>

        <HomeRow
          id="solar-installation"
          imgSrc="/images/Swastik.jpeg"
          imgAlt="Solar panel installation service"
          label="Solar Service"
          leftContent={
            <>
              <h2 style={{ margin: "0 0 6px 0" }}>Solar Panel Installation</h2>
              <p style={{ margin: 0, color: "#374045" }}>
                <strong>Office/base:</strong> {officeLocation}
              </p>
              <p style={{ margin: "10px 0 0 0", color: "#374045" }}>
                WhatsApp:{" "}
                <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2" }}>
                  {DISPLAY_PHONE}
                </a>
              </p>
            </>
          }
        >
          <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Solar Panel Installation Service — Himanshu Tiwari</h2>
          <p style={{ margin: 0, color: "#274153", lineHeight: 1.7 }}>
            Sun (Surya) stands for <strong>power</strong>, <strong>energy</strong>, and <strong>visibility</strong>. If you want to reduce your electricity bill and go renewable,
            I also provide <strong>solar panel installation</strong>.
          </p>

          <ul style={{ margin: "10px 0 0 18px", color: "#1f2a44", lineHeight: 1.7 }}>
            <li>Rooftop solar installation (home & small business)</li>
            <li>Site visit & basic requirement discussion</li>
            <li>Panel placement and wiring coordination</li>
            <li>Timeline & budget planning</li>
          </ul>

          <div style={{ marginTop: 12, padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
            <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 6 }}>Contact Form (Solar Panel Installation Enquiry)</div>

            <form onSubmit={submitSolarEnquiry} style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label htmlFor="sp-name" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Your Name*
                    </label>
                    <input
                      id="sp-name"
                      value={solarForm.name}
                      onChange={updateSolarField("name")}
                      placeholder="Full name"
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      autoComplete="name"
                    />
                  </div>
                  <div>
                    <label htmlFor="sp-phone" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Mobile / WhatsApp*
                    </label>
                    <input
                      id="sp-phone"
                      value={solarForm.phone}
                      onChange={updateSolarField("phone")}
                      placeholder="e.g. +91 93xxxxxxx"
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      autoComplete="tel"
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label htmlFor="sp-email" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Email (optional)
                    </label>
                    <input
                      id="sp-email"
                      type="email"
                      value={solarForm.email}
                      onChange={updateSolarField("email")}
                      placeholder="you@example.com"
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      autoComplete="email"
                    />
                  </div>
                  <div>
                    <label htmlFor="sp-site" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Site address (optional)
                    </label>
                    <input
                      id="sp-site"
                      value={solarForm.siteAddress}
                      onChange={updateSolarField("siteAddress")}
                      placeholder="City / area / full address"
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      autoComplete="street-address"
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label htmlFor="sp-budget" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Budget (optional)
                    </label>
                    <input
                      id="sp-budget"
                      value={solarForm.budget}
                      onChange={updateSolarField("budget")}
                      placeholder="e.g. ₹80,000"
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                    />
                  </div>
                  <div>
                    <label htmlFor="sp-timeline" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Timeline (optional)
                    </label>
                    <input
                      id="sp-timeline"
                      value={solarForm.timeline}
                      onChange={updateSolarField("timeline")}
                      placeholder="e.g. 1-2 weeks"
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="sp-message" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                    Requirement*
                  </label>
                  <textarea
                    id="sp-message"
                    value={solarForm.message}
                    onChange={updateSolarField("message")}
                    placeholder="Example: Home rooftop solar, approx monthly bill, and when you want installation."
                    rows={3}
                    style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                  />
                  <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071" }}>
                    Tip: Mention monthly electricity bill, roof space, and preferred timeline.
                  </div>
                </div>

                {error ? (
                  <div style={{ background: "#fff3f3", border: "1px solid #ffd2d2", color: "#7a0b0b", padding: 10, borderRadius: 10 }}>
                    {error}
                  </div>
                ) : null}
                {notice ? (
                  <div style={{ background: "#f0fff4", border: "1px solid #c8f0d4", color: "#14532d", padding: 10, borderRadius: 10 }}>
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
                    {submitting ? "Sending…" : "Send Enquiry"}
                  </button>
                  <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>
                    WhatsApp {DISPLAY_PHONE}
                  </a>
                  <a href={SMS_LINK} style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>
                    SMS
                  </a>
                  <a href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>
                    Email
                  </a>
                </div>
              </form>
          </div>
        </HomeRow>
      </div>
    </main>
  );
}