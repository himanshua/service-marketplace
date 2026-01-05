"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import tarotDeck from "./deck";

const spreadSizes = {
  quick: 1,
  trio: 3,
  clarity: 5,
};

const spreadCopy = {
  quick: {
    title: "Rapid Draw",
    description: "A single headline card to name today's focus.",
  },
  trio: {
    title: "Triad Insight",
    description: "Past, present, and next step in one sweep.",
  },
  clarity: {
    title: "Full Spread Pulse",
    description: "Five-card snapshot for deeper planning.",
  },
};

function sampleCards(count) {
  const pool = [...tarotDeck];
  const result = [];
  const maxCount = Math.min(count, pool.length);
  while (result.length < maxCount && pool.length) {
    const index = Math.floor(Math.random() * pool.length);
    const [picked] = pool.splice(index, 1);
    const reversed = Math.random() < 0.45;
    result.push({ ...picked, posture: reversed ? "reversed" : "upright" });
  }
  return result;
}

function KeywordsHighlight({ cards }) {
  const mergedKeywords = useMemo(() => {
    if (!cards.length) return [];
    const seen = new Set();
    const collected = [];
    cards.forEach((card) => {
      card.keywords.forEach((keyword) => {
        const lower = keyword.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          collected.push(keyword);
        }
      });
    });
    return collected.slice(0, 6);
  }, [cards]);

  if (!mergedKeywords.length) return null;

  return (
    <div
      style={{
        marginTop: 16,
        padding: "12px 16px",
        borderRadius: 10,
        background: "#f3f4f6",
        color: "#111827",
        fontSize: "0.95rem",
        lineHeight: 1.5,
      }}
    >
      <strong style={{ fontSize: "0.9rem", letterSpacing: "0.08em" }}>Themes in play:</strong>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        {mergedKeywords.map((keyword) => (
          <span
            key={keyword}
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "6px 12px",
              borderRadius: 999,
              background: "#e0e7ff",
              color: "#3730a3",
              fontSize: "0.85rem",
            }}
          >
            {keyword}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function PickACardTarotClient() {
  const [spreadKey, setSpreadKey] = useState(null);
  const [cards, setCards] = useState([]);
  const [shuffling, setShuffling] = useState(false);
  const shuffleTimerRef = useRef();

  const drawCards = (key) => {
    const cardCount = spreadSizes[key] || 1;
    setSpreadKey(key);
    setShuffling(true);
    if (shuffleTimerRef.current) {
      clearTimeout(shuffleTimerRef.current);
    }
    shuffleTimerRef.current = setTimeout(() => {
      setCards(sampleCards(cardCount));
      setShuffling(false);
    }, 360);
  };

  const resetSpread = () => {
    setCards([]);
    setSpreadKey(null);
    setShuffling(false);
    if (shuffleTimerRef.current) {
      clearTimeout(shuffleTimerRef.current);
      shuffleTimerRef.current = undefined;
    }
  };

  const spreadTitle = spreadKey ? spreadCopy[spreadKey]?.title : "Your Digital Deck";
  const spreadDescription = spreadKey ? spreadCopy[spreadKey]?.description : "Choose a spread to shuffle the virtual deck.";

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "96px 20px 120px",
        background: "radial-gradient(circle at top, #eef2ff 0%, #f8fafc 45%, #ffffff 100%)",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div style={{ width: "100%", maxWidth: 1080 }}>
        <header style={{ textAlign: "center", marginBottom: 48 }}>
          <p style={{ fontSize: "0.85rem", letterSpacing: "0.2em", color: "#6366f1", textTransform: "uppercase" }}>
            In progress beta
          </p>
          <h1
            style={{
              fontSize: "2.75rem",
              fontWeight: 700,
              color: "#111827",
              marginBottom: 16,
              letterSpacing: "0.04em",
            }}
          >
            🔮 Pick a Card Tarot
          </h1>
          <p
            style={{
              maxWidth: 720,
              margin: "0 auto",
              color: "#374151",
              lineHeight: 1.7,
              fontSize: "1.05rem",
            }}
          >
            Grab this for a rapid digital draw, then expand into a full spread whenever you need extra insight. Shuffle anytime, jot
            reflections, and revisit when you want a second read on the day.
          </p>
        </header>

        <section
          style={{
            background: "rgba(255,255,255,0.82)",
            borderRadius: 28,
            padding: "40px 32px",
            boxShadow: "0 28px 80px rgba(99, 102, 241, 0.12)",
            border: "1px solid rgba(129, 140, 248, 0.18)",
            backdropFilter: "blur(6px)",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginBottom: 32 }}>
            <button
              type="button"
              onClick={() => drawCards("quick")}
              disabled={shuffling}
              style={buttonStyle(spreadKey === "quick")}
            >
              {shuffling && spreadKey === "quick" ? "Shuffling…" : "Quick Draw"}
              <span style={buttonSubtext}>One card reset</span>
            </button>
            <button
              type="button"
              onClick={() => drawCards("trio")}
              disabled={shuffling}
              style={buttonStyle(spreadKey === "trio")}
            >
              {shuffling && spreadKey === "trio" ? "Aligning…" : "Three-Card Sweep"}
              <span style={buttonSubtext}>Past / Present / Next</span>
            </button>
            <button
              type="button"
              onClick={() => drawCards("clarity")}
              disabled={shuffling}
              style={buttonStyle(spreadKey === "clarity")}
            >
              {shuffling && spreadKey === "clarity" ? "Expanding…" : "Five-Card Clarity"}
              <span style={buttonSubtext}>Focus + obstacles + support</span>
            </button>
            <button
              type="button"
              onClick={resetSpread}
              disabled={shuffling || cards.length === 0}
              style={{
                ...buttonStyle(false),
                background: "#f3f4f6",
                color: "#4b5563",
                borderColor: "#d1d5db",
              }}
            >
              Reset table
            </button>
          </div>

          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <h2 style={{ fontSize: "1.6rem", fontWeight: 600, color: "#1f2937", marginBottom: 6 }}>{spreadTitle}</h2>
            <p style={{ color: "#4b5563", fontSize: "0.95rem" }}>{spreadDescription}</p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 24,
              transition: "opacity 0.25s ease",
              opacity: shuffling ? 0.45 : 1,
            }}
          >
            {cards.length === 0 && (
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(59,130,246,0.1))",
                  borderRadius: 20,
                  padding: "36px 28px",
                  border: "1px dashed rgba(79, 70, 229, 0.45)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  color: "#4338ca",
                  minHeight: 220,
                }}
              >
                <span style={{ fontSize: "2rem", marginBottom: 12 }}>✨</span>
                <p style={{ fontWeight: 600, fontSize: "1.05rem" }}>Your table is clear.</p>
                <p style={{ fontSize: "0.95rem", marginTop: 6 }}>
                  Tap a spread above to shuffle the deck and pull a headline card.
                </p>
              </div>
            )}
            {cards.map((card, index) => (
              <article
                key={`${card.id}-${card.posture}-${index}`}
                style={{
                  background: "#ffffff",
                  borderRadius: 22,
                  padding: "28px 24px",
                  boxShadow: "0 18px 45px rgba(30, 64, 175, 0.12)",
                  border: "1px solid rgba(191, 219, 254, 0.5)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  minHeight: 260,
                }}
              >
                <span style={{ color: "#6b7280", fontSize: "0.85rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  Card {index + 1}
                </span>
                <h3 style={{ fontSize: "1.35rem", marginTop: 12, marginBottom: 4, color: "#1f2937" }}>{card.name}</h3>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "fit-content",
                    marginBottom: 16,
                    padding: "6px 14px",
                    borderRadius: 999,
                    fontSize: "0.8rem",
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    background: card.posture === "upright" ? "#dcfce7" : "#fee2e2",
                    color: card.posture === "upright" ? "#15803d" : "#b91c1c",
                  }}
                >
                  {card.posture}
                </span>
                <p style={{ color: "#4b5563", fontSize: "0.95rem", lineHeight: 1.6 }}>
                  {card.posture === "upright" ? card.upright : card.reversed}
                </p>
                <div style={{ marginTop: "auto" }}>
                  <p style={{ color: "#6b7280", fontSize: "0.8rem", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 }}>
                    Keywords
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {card.keywords.map((keyword) => (
                      <span
                        key={keyword}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 12,
                          background: "#eff6ff",
                          color: "#1d4ed8",
                          fontSize: "0.78rem",
                        }}
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>

          <KeywordsHighlight cards={cards} />

          <footer
            style={{
              marginTop: 36,
              paddingTop: 24,
              borderTop: "1px solid rgba(191, 219, 254, 0.6)",
              display: "flex",
              flexDirection: "column",
              gap: 14,
              alignItems: "center",
            }}
          >
            <p style={{ color: "#4b5563", fontSize: "0.9rem", textAlign: "center", maxWidth: 680 }}>
              Keep notes in your journal or share reflections inside AheadTerra's feedback space. This beta will evolve with custom
              spreads and card art—send ideas and we will weave them into the next release.
            </p>
            <Link
              href={{ pathname: "/", hash: "feedback-section" }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 18px",
                borderRadius: 999,
                background: "#4f46e5",
                color: "#ffffff",
                fontWeight: 600,
                textDecoration: "none",
                letterSpacing: "0.06em",
              }}
            >
              Join beta; share feedback
              <span aria-hidden="true">→</span>
            </Link>
          </footer>
        </section>
      </div>
    </main>
  );
}

function buttonStyle(isActive) {
  return {
    position: "relative",
    minWidth: 180,
    padding: "14px 18px",
    borderRadius: 16,
    border: `1px solid ${isActive ? "#4f46e5" : "#dbeafe"}`,
    background: isActive ? "linear-gradient(135deg, #4f46e5, #6366f1)" : "#ffffff",
    color: isActive ? "#ffffff" : "#1d4ed8",
    boxShadow: isActive ? "0 14px 30px rgba(79, 70, 229, 0.25)" : "0 10px 24px rgba(59, 130, 246, 0.12)",
    fontWeight: 600,
    letterSpacing: "0.05em",
    cursor: "pointer",
    transition: "transform 0.18s ease, box-shadow 0.18s ease",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 4,
  };
}

const buttonSubtext = {
  fontSize: "0.75rem",
  fontWeight: 500,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
};
