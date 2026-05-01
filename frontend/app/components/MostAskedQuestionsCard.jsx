"use client";

import { useEffect, useMemo, useState } from "react";

const ROTATE_SECONDS = 4;

const MOST_ASKED_QUESTIONS = [
  "Will my marriage improve this month?",
  "Will childbirth bring positive changes in my life this year?",
  "Will I get a better job offer in the next 90 days?",
  "Should I change my current business direction now?",
  "Will my relationship become stable this year?",
  "Is this the right time to move abroad?",
];

export default function MostAskedQuestionsCard({ waBaseUrl }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [countdown, setCountdown] = useState(ROTATE_SECONDS);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCurrentIndex((idx) => (idx + 1) % MOST_ASKED_QUESTIONS.length);
          return ROTATE_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const currentQuestion = MOST_ASKED_QUESTIONS[currentIndex];
  const nextQuestion = useMemo(
    () => MOST_ASKED_QUESTIONS[(currentIndex + 1) % MOST_ASKED_QUESTIONS.length],
    [currentIndex]
  );

  const waHref = `${waBaseUrl}?text=${encodeURIComponent(
    `Hi, I want guidance on this question: ${currentQuestion} Source: home_offer_most_asked`
  )}`;

  return (
    <article
      style={{
        background: "#fdf4ff",
        border: "2px solid #f0abfc",
        borderRadius: 12,
        padding: 12,
        boxShadow: "0 10px 28px rgba(15, 23, 42, 0.10)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "inline-block",
          marginBottom: 8,
          background: "#a21caf",
          color: "#fff",
          fontWeight: 800,
          fontSize: 12,
          padding: "4px 8px",
          borderRadius: 999,
        }}
      >
        MOST ASKED
      </div>

      <h3 style={{ margin: "0 0 6px", color: "#111827", fontSize: 17 }}>What's bothering you most? ✨</h3>

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
        <span style={{ color: "#86198f", fontWeight: 700, fontSize: 13 }}>⏳{countdown}</span>
        <button
          type="button"
          onClick={() => setSoundOn((v) => !v)}
          style={{
            border: "1px solid #d8b4fe",
            background: "#fff",
            color: "#6b21a8",
            borderRadius: 999,
            padding: "4px 8px",
            fontWeight: 700,
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          {soundOn ? "🔊 Sound on" : "🔈 Sound off"}
        </button>
      </div>

      <p style={{ margin: "0 0 6px", color: "#581c87", fontWeight: 800, fontSize: 15 }}>✨ {currentQuestion}</p>
      <p style={{ margin: "0 0 8px", color: "#6b21a8", fontSize: 13 }}>
        Ask this now, or wait {countdown} seconds for the next idea.
      </p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <a
          href="#consultation-full-name"
          style={{
            textDecoration: "none",
            background: "#fff",
            color: "#7e22ce",
            border: "1px solid #d8b4fe",
            fontWeight: 800,
            fontSize: 13,
            padding: "8px 10px",
            borderRadius: 9,
          }}
        >
          📝 Ask on Terra form
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            textDecoration: "none",
            background: "#7e22ce",
            color: "#fff",
            fontWeight: 800,
            fontSize: 13,
            padding: "8px 10px",
            borderRadius: 9,
          }}
        >
          💬 Ask via WhatsApp
        </a>
      </div>

      <p style={{ margin: "0 0 6px", color: "#581c87", fontWeight: 700, fontSize: 14 }}>💖 {nextQuestion}</p>
      <p style={{ margin: 0, color: "#6b21a8", fontSize: 12 }}>
        Auto-rotates every 4 seconds.
      </p>
    </article>
  );
}
