"use client";

import "../globals.css";
import "../profile/profile.css";
import UniversalShareBar from "../components/UniversalShareBar";
import React, { useMemo, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const WHATSAPP_NUMBER = "919336254564";
const DISPLAY_PHONE = "+91 9336254564";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;
const SMS_E164 = "+919336254564";
const SMS_LINK = `sms:${SMS_E164}`;

export default function Page20Client() {
  const officeLocation = "Lucknow, Uttar Pradesh, India";
  const shareChoices = ["20-house10-a", "20-house10-b"];
  const shareBaseUrl = "https://astro.aheadterra.com/20";
  const sharePageBase = "https://aheadterra.com/share";
  const shareImages = {
    "20-house10-a": {
      label: "10th House – Dasham Bhava (Image 1)",
      image: "https://aheadterra.com/images/career.jpg",
      description: "Karma, career, reputation, authority, and achievements.",
      slug: "dasham-bhava",
      url: sharePageBase + "/dasham-bhava",
    },
    "20-house10-b": {
      label: "10th House – Dasham Bhava (Image 2)",
      image: "https://aheadterra.com/images/webdeveloper1.jpeg",
      description: "Time, discipline, responsibility — the public path of work.",
      slug: "dasham-bhava-2",
      url: sharePageBase + "/dasham-bhava-2",
    },
  };

  const [webForm, setWebForm] = useState({
    name: "",
    phone: "",
    email: "",
    website: "",
    budget: "",
    timeline: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const updateWebField = (key) => (e) => {
    const value = e?.target?.value ?? "";
    setWebForm((prev) => ({ ...prev, [key]: value }));
  };

  const sourceUrl = useMemo(() => {
    try {
      return typeof window !== "undefined" ? window.location.href : "https://astro.aheadterra.com/20";
    } catch {
      return "https://astro.aheadterra.com/20";
    }
  }, []);

  async function submitWebDevEnquiry(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        enquiryType: "webdev",
        name: String(webForm.name || "").trim(),
        phone: String(webForm.phone || "").trim(),
        email: String(webForm.email || "").trim(),
        website: String(webForm.website || "").trim(),
        budget: String(webForm.budget || "").trim(),
        timeline: String(webForm.timeline || "").trim(),
        message: String(webForm.message || "").trim(),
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
      setWebForm({ name: "", phone: "", email: "", website: "", budget: "", timeline: "", message: "" });
    } catch (err) {
      console.error("Web-dev enquiry submit failed", err);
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
                src="/images/career.jpg"
                alt="Dasham Bhava – 10th House (career & karma)"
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
                src="/images/webdeveloper1.jpeg"
                alt="Dasham Bhava – discipline, responsibility, and public life"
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

            <h2 style={{ color: "#0d47a1", margin: 0 }}>10th House – Dasham Bhava (दशम भाव)</h2>
            <p style={{ margin: 0, color: "#555" }}>Career, karma, status, public image, leadership, and achievements.</p>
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

            <h1>Tenth House (Dasham Bhava) in Astrology: दशम भाव</h1>
            <p style={{ color: "#4a6071", lineHeight: 1.7 }}>
              <strong>Tenth House / दशम भाव</strong>
            </p>

            <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
              <li>Karma (work), profession, and vocation</li>
              <li>Public status, reputation, and recognition</li>
              <li>Authority, leadership, and responsibility</li>
              <li>Achievements, milestones, and legacy</li>
              <li>Interaction with institutions and governance</li>
            </ul>

            <h2>Practical Notes</h2>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              The 10th house shows the <strong>visible part of your life</strong>: what you do in the world, what you become known for, and how your work supports
              your stability. A strong 10th house supports consistent progress, respect, and career outcomes through disciplined effort.
            </p>

            <h2>Keywords & Concepts</h2>
            <ul style={{ marginLeft: 20, color: "#1f2a44" }}>
              <li>Career & profession</li>
              <li>Status & public image</li>
              <li>Authority, leadership & responsibility</li>
              <li>Work ethic, consistency & discipline</li>
              <li>Achievements, awards & recognition</li>
            </ul>

            <h2>Essence</h2>
            <p>
              The 10th house reveals how your <strong>karma becomes visible</strong> — through work, contribution, responsibility, and the reputation you build over
              time.
            </p>

            <h2>Practical Guidance</h2>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              If your 10th house is strong, focus on long-term mastery, leadership, and building a clear professional identity. If challenged, keep your plan
              simple: build one core skill, show up consistently, and choose work that matches your nature.
            </p>

            <figure style={{ margin: "0 0 12px 0", textAlign: "center" }}>
              <img
                src="/images/Rama.JPG"
                alt="Lord Rama - Tenth House example"
                style={{
                  width: "100%",
                  maxWidth: 360,
                  height: "auto",
                  borderRadius: 12,
                  boxShadow: "0 12px 26px rgba(0,0,0,0.12)",
                }}
              />
              <figcaption style={{ marginTop: 10, fontSize: 14, color: "#4a6071" }}>
                The Tenth house governs karma, leadership, and public reputation.
              </figcaption>
            </figure>

            <h2>Lord Rama’s Tenth House Note</h2>
            <div style={{ color: "#274153", lineHeight: 1.6, marginBottom: 18 }}>
              <p>
                In traditional Jyotish framing, <strong>Lord Rama</strong> represents the ideal of righteous action (dharma in karma). This directly resonates with
                the <strong>10th house</strong>, which shows what you are known for in the world: your work, responsibility, authority, and public standing.
              </p>
              <p>
                <strong>Karma & Duty:</strong> The 10th house is the house of action. Rama’s life is remembered for choosing duty over comfort — the essence of a
                strong karmic path.
              </p>
              <p>
                <strong>Authority & Governance:</strong> The 10th connects to leadership and institutions. Rama’s kingship symbolizes ethical authority — power used
                with restraint and accountability.
              </p>
              <p>
                <strong>Public Reputation:</strong> The 10th house also rules reputation. Rama’s name became synonymous with integrity, showing how consistent
                decisions build respect over time.
              </p>
              <p>
                <strong>Legacy:</strong> The 10th house indicates long-term achievements. Rama’s story highlights how sustained discipline creates a legacy that outlives
                temporary success.
              </p>
            </div>

            <h2>📊 10th House Career Chart (Quick Reference)</h2>
            <p style={{ color: "#274153", lineHeight: 1.6, marginTop: 0 }}>
              Use this as a quick guide when a planet strongly influences your 10th house (by placement/aspects) or your 10th lord. Exact results depend on the full
              birth chart.
            </p>

            <div
              style={{
                marginTop: 12,
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 10,
              }}
            >
              {[
                {
                  title: "Sun",
                  subtitle: "Authority • Leadership • Government",
                  items: ["Management roles", "Administration/government", "Entrepreneurship", "Public-facing leadership"],
                },
                {
                  title: "Moon",
                  subtitle: "Public dealing • Care • Hospitality",
                  items: ["Customer-centric careers", "Healthcare/support", "Hospitality/food", "Real estate/public relations"],
                },
                {
                  title: "Mars",
                  subtitle: "Action • Engineering • Defense",
                  items: ["Engineering/technical work", "Police/defense", "Sports/fitness", "Operations & execution"],
                },
                {
                  title: "Mercury",
                  subtitle: "Communication • Business • Analytics",
                  items: ["Sales/marketing", "Writing/teaching", "IT/software/analytics", "Trading/business"],
                },
                {
                  title: "Jupiter",
                  subtitle: "Guidance • Knowledge • Ethics",
                  items: ["Teaching/training", "Law/advisory", "Finance/banking (ethics-driven)", "Counseling/mentorship"],
                },
                {
                  title: "Venus",
                  subtitle: "Creativity • Luxury • Relationships",
                  items: ["Design/arts/media", "Beauty/fashion", "Branding", "Client relationship roles"],
                },
                {
                  title: "Saturn",
                  subtitle: "Discipline • Structure • Long-term work",
                  items: ["Corporate/government service", "Compliance/audit", "Construction/industry", "Process & systems"],
                },
                {
                  title: "Rahu",
                  subtitle: "Mass influence • Tech • Foreign links",
                  items: ["Technology/startups", "Digital marketing", "Foreign/MNC careers", "Unconventional professions"],
                },
              ].map((card) => (
                <div
                  key={card.title}
                  style={{
                    border: "1px solid #cbd6e2",
                    borderRadius: 12,
                    padding: "12px 12px",
                    background: "#fff",
                  }}
                >
                  <div style={{ fontWeight: 950, color: "#0d366e", fontSize: 16 }}>{card.title}</div>
                  <div style={{ marginTop: 6, color: "#4a6071", fontWeight: 800, lineHeight: 1.4 }}>{card.subtitle}</div>
                  <ul style={{ margin: "10px 0 0 18px", color: "#1f2a44", lineHeight: 1.6 }}>
                    {card.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 18, padding: 14, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }} id="web-development">
                Web Development Services — Himanshu Tiwari
              </h2>
              <p style={{ margin: 0, color: "#274153", lineHeight: 1.7 }}>
                The 10th house is about <strong>career</strong> and <strong>work outcomes</strong>. If you want to grow your business or personal brand online, I also
                provide professional <strong>web development</strong> services.
              </p>
              <p style={{ margin: "10px 0 0 0", color: "#274153", lineHeight: 1.7 }}>
                <strong>Office/base:</strong> {officeLocation}
              </p>
              <ul style={{ margin: "10px 0 0 18px", color: "#1f2a44", lineHeight: 1.7 }}>
                <li>Website & landing pages (fast, mobile-first)</li>
                <li>Next.js / React frontends</li>
                <li>Node.js / Express backend APIs</li>
                <li>MongoDB integration and admin dashboards</li>
                <li>SEO basics, analytics, and performance improvements</li>
              </ul>

              <div style={{ marginTop: 12, padding: 12, borderRadius: 12, border: "1px solid #d1d9de", background: "#fff" }}>
                <div style={{ fontWeight: 950, color: "#0d366e", marginBottom: 6 }}>Contact Form (Web Development Enquiry)</div>
                <form onSubmit={submitWebDevEnquiry} style={{ display: "grid", gap: 10 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div>
                      <label htmlFor="wd-name" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Your Name*
                      </label>
                      <input
                        id="wd-name"
                        value={webForm.name}
                        onChange={updateWebField("name")}
                        placeholder="Full name"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                        autoComplete="name"
                      />
                    </div>
                    <div>
                      <label htmlFor="wd-phone" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Mobile / WhatsApp*
                      </label>
                      <input
                        id="wd-phone"
                        value={webForm.phone}
                        onChange={updateWebField("phone")}
                        placeholder="e.g. +91 93xxxxxxx"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                        autoComplete="tel"
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div>
                      <label htmlFor="wd-email" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Email (optional)
                      </label>
                      <input
                        id="wd-email"
                        type="email"
                        value={webForm.email}
                        onChange={updateWebField("email")}
                        placeholder="you@example.com"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                        autoComplete="email"
                      />
                    </div>
                    <div>
                      <label htmlFor="wd-website" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Website / App link (optional)
                      </label>
                      <input
                        id="wd-website"
                        value={webForm.website}
                        onChange={updateWebField("website")}
                        placeholder="https://..."
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div>
                      <label htmlFor="wd-budget" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Budget (optional)
                      </label>
                      <input
                        id="wd-budget"
                        value={webForm.budget}
                        onChange={updateWebField("budget")}
                        placeholder="e.g. ₹25,000 or $500"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      />
                    </div>
                    <div>
                      <label htmlFor="wd-timeline" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Timeline (optional)
                      </label>
                      <input
                        id="wd-timeline"
                        value={webForm.timeline}
                        onChange={updateWebField("timeline")}
                        placeholder="e.g. 2 weeks"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="wd-message" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      What do you want to build?*
                    </label>
                    <textarea
                      id="wd-message"
                      value={webForm.message}
                      onChange={updateWebField("message")}
                      placeholder="Example: I need a business website with 5 pages + contact form + SEO."
                      rows={3}
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                    />
                    <div style={{ marginTop: 6, fontSize: 12, color: "#4a6071" }}>
                      Tip: Mention pages, features, domain/hosting, and your preferred timeline.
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
                      WhatsApp
                    </a>
                    <a href={SMS_LINK} style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>
                      SMS
                    </a>
                  </div>
                </form>
              </div>

              <p style={{ margin: "10px 0 0 0", color: "#274153", lineHeight: 1.7 }}>
                <strong>Email:</strong> <a href="mailto:himanshu@aheadterra.com">himanshu@aheadterra.com</a>
                <br />
                <strong>WhatsApp:</strong> <a href={WHATSAPP_LINK}>{DISPLAY_PHONE}</a>
                <br />
                <strong>SMS:</strong> <a href={SMS_LINK}>{DISPLAY_PHONE}</a>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
