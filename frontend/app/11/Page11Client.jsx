"use client";

import { useMemo } from 'react';
import "../globals.css";
import "../profile/profile.css";
import UniversalShareBar from '../components/UniversalShareBar.jsx';

export default function Page11Client() {
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin) ? window.location.origin : 'https://aheadterra.com';
  const sharePageUrl = `${origin}/11`;
  const shareImageUrl = `${origin}/images/Raghuvansh.jpg`;
  const pageShareChoices = ['page-share'];
  const pageShareImages = useMemo(() => ({
    'page-share': {
      label: '2nd House – Dhana',
      title: '2nd House – Dhana / Kutumb Bhava',
      description: 'Wealth, family, voice, possessions, values, and communication.',
      image: shareImageUrl,
      url: sharePageUrl,
      copy: `Explore the Second House: ${sharePageUrl}`,
    },
  }), [shareImageUrl, sharePageUrl]);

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
            <img
              src="/images/Raghuvansh.jpg"
              alt="Dhana / Kutumb / Vani Bhava"
              style={{
                width: "100%",
                maxWidth: 320,
                height: 220,
                objectFit: "cover",
                borderRadius: 12,
                boxShadow: "0 12px 26px rgba(0,0,0,0.18)",
              }}
            />
            <h2 style={{ color: "#0d47a1", margin: 0 }}>2nd House – Dhana / Kutumb / Vani Bhava</h2>
            <p style={{ margin: 0, color: "#555" }}>
              Wealth, family, voice, possessions, values, and communication.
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
            <UniversalShareBar shareChoices={pageShareChoices} shareImages={pageShareImages} shareBaseUrl={sharePageUrl} />
              <UniversalShareBar mode="inline" shareChoices={pageShareChoices} shareImages={pageShareImages} shareBaseUrl={sharePageUrl} />
            <h1>Second House (Dhana) in Astrology: Kutumbha-Bhava / कुटुम्भ-भाव</h1>
            <p style={{ color: "#4a6071", lineHeight: 1.7 }}>
              The Second House is about धन (wealth), कुटुम्ब (family), and वाणी (speech). It reveals savings, lineage, values, face/voice,
              food habits, early learning, and how you store resources.
            </p>

            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              <strong>Key words:</strong>
              <br />
              कुटुम्ब (kutumba) = family<br />
              धन (dhana) = wealth<br />
              कुल (kula) = clan / lineage<br />
              शुक्रगृह (śukra-gṛha) = Venus house
            </p>

            <p style={{ fontSize: 14, color: "#566270" }}>
              <strong>Simple line:</strong> Dhana Bhava (Second Bhava) is Kutumb Bhava — your family and what you own. It explains wealth, values,
              and how sweet or strong your speech is.
            </p>

            <h2>Lord Rama’s Second House</h2>
            <p>
              Lord Rama’s 2nd house (Leo) hosts the Sun, tying wealth and family honor to identity. This placement grants noble values, powerful voice,
              and duty-driven stewardship of resources.
            </p>

            <figure style={{ margin: "0 0 12px 0", textAlign: "center" }}>
              <img
                src="/images/Rama.JPG"
                alt="Birth chart of Lord Rama highlighting Second House"
                style={{
                  width: "100%",
                  maxWidth: 360,
                  height: "auto",
                  borderRadius: 12,
                  boxShadow: "0 12px 26px rgba(0,0,0,0.18)",
                }}
              />
              <figcaption style={{ marginTop: 10, fontSize: 14, color: "#4a6071" }}>
                Birth chart of Lord Rama – Second House illuminated by the Sun, showing Dhana Bhava strength.
              </figcaption>
            </figure>

            <h2>Second House + Wealth & Speech</h2>
            <p>
              Planets in Dhana Bhava determine financial habits, savings, family support, voice quality, and respect. Benefics bring eloquence,
              tasteful living, and stable resources; malefics can cause disputes, harsh speech, or spending swings.
            </p>

            <h2>🌟 Example of Strong Second House</h2>
            <p>
              <strong>Lata Mangeshkar – Bhava 2 perfection</strong>
              <br />
              (Born 28 Sep 1929, Indore. Times vary, yet her life mirrors Dhana/Kutumb symbolism.)
            </p>
            <ul style={{ marginLeft: 20, color: "#1f2a44" }}>
              <li>Legendary वाणी, soft speech, humility.</li>
              <li>Wealth via art, global respect, cultural impact.</li>
              <li>Family-rooted sanskaras and stability.</li>
            </ul>
            <p style={{ color: "#4a6071" }}>
              Reported placements: Asc Gemini/Taurus, Moon Cancer (Ashlesha), Sun & Mercury Virgo, Venus Leo, Mars Libra, Jupiter Taurus,
              Saturn Sagittarius, Rahu Aries. Regardless of exact chart, her voice + wealth + lineage highlight pure 2nd-house magic.
            </p>

            
          </div>
        </section>
      </div>
    </main>
  );
}