"use client";

import "../globals.css";
import "../profile/profile.css";
import UniversalShareBar from "../components/UniversalShareBar";
import React from "react";

const WHATSAPP_NUMBER = "919336254564";
const DISPLAY_PHONE = "+91 9336254564";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;
const SMS_E164 = "+919336254564";
const SMS_LINK = `sms:${SMS_E164}`;

export default function Page20Client() {
  const shareChoices = ["20-house10-a", "20-house10-b"];
  const shareBaseUrl = "https://aheadterra.com/20";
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
      image: "https://aheadterra.com/images/Time.jpg",
      description: "Time, discipline, responsibility — the public path of work.",
      slug: "dasham-bhava-2",
      url: sharePageBase + "/dasham-bhava-2",
    },
  };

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
                src="/images/Time.jpg"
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

            <div style={{ marginTop: 18, padding: 14, borderRadius: 12, border: "1px solid #d9e8ff", background: "#f4f8ff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }} id="web-development">
                Web Development Services — Himanshu Tiwari
              </h2>
              <p style={{ margin: 0, color: "#274153", lineHeight: 1.7 }}>
                The 10th house is about <strong>career</strong> and <strong>work outcomes</strong>. If you want to grow your business or personal brand online, I also
                provide professional <strong>web development</strong> services.
              </p>
              <ul style={{ margin: "10px 0 0 18px", color: "#1f2a44", lineHeight: 1.7 }}>
                <li>Website & landing pages (fast, mobile-first)</li>
                <li>Next.js / React frontends</li>
                <li>Node.js / Express backend APIs</li>
                <li>MongoDB integration and admin dashboards</li>
                <li>SEO basics, analytics, and performance improvements</li>
              </ul>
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
