"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const ROTATE_SECONDS = 4;

const MOST_ASKED_QUESTIONS = [
  "Will my marriage improve this month?",
  "Will childbirth bring positive changes in my life this year?",
  "Will I get a better job offer in the next 90 days?",
  "Should I change my current business direction now?",
  "Will my relationship become stable this year?",
  "Is this the right time to move abroad?",
];

const LOVE_FOCUS_QUESTIONS = [
  "Will my relationship become stable this year?",
  "What is blocking my love life right now?",
  "Will my partner become emotionally closer to me?",
  "Will reconciliation happen in this relationship?",
  "What is missing in love in my current phase?",
  "Will marriage talks move forward soon?",
];

export default function MostAskedQuestionsCard() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [countdown, setCountdown] = useState(ROTATE_SECONDS);
  const [soundOn, setSoundOn] = useState(true);
  const audioContextRef = useRef(null);

  const ensureAudioContext = () => {
    if (typeof window === "undefined") return null;
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioContextRef.current = new AudioContextClass();
    }
    return audioContextRef.current;
  };

  const playRotationBeep = () => {
    if (!soundOn) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // Ignore audio errors (browser policy/device restrictions).
    }
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCurrentIndex((idx) => (idx + 1) % MOST_ASKED_QUESTIONS.length);
          playRotationBeep();
          return ROTATE_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [soundOn]);

  useEffect(() => {
    return () => {
      if (audioContextRef.current && typeof audioContextRef.current.close === "function") {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  const currentQuestion = MOST_ASKED_QUESTIONS[currentIndex];
  const nextQuestion = useMemo(
    () => LOVE_FOCUS_QUESTIONS[currentIndex % LOVE_FOCUS_QUESTIONS.length],
    [currentIndex]
  );

  const buildChooseHref = (questionText) => {
    const params = new URLSearchParams();
    params.set("offer", "home_offer_quick_reading");
    params.set("source", "home_offer_most_asked");
    params.set("question", questionText);
    return `/?${params.toString()}#consultation-full-name`;
  };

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
        CHOOSE PACKAGE
      </div>

      <div
        style={{
          position: "relative",
          borderRadius: 10,
          overflow: "hidden",
          marginBottom: 10,
          border: "1px solid #f0abfc",
        }}
      >
        <img
          src="/images/reading.jpg"
          alt="Most asked astrology questions"
          loading="lazy"
          style={{
            width: "100%",
            height: 150,
            objectFit: "cover",
            display: "block",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(15,23,42,0.04) 0%, rgba(15,23,42,0.42) 100%)",
          }}
        />
      </div>

      <h3 style={{ margin: "0 0 6px", color: "#111827", fontSize: 17 }}>What's bothering you most? ✨</h3>

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
        <span style={{ color: "#86198f", fontWeight: 700, fontSize: 13 }}>⏳{countdown}</span>
        <button
          type="button"
          onClick={() => {
            const ctx = ensureAudioContext();
            if (ctx && ctx.state === "suspended") {
              ctx.resume().catch(() => {});
            }
            setSoundOn((v) => {
              const next = !v;
              if (next) {
                setTimeout(() => playRotationBeep(), 0);
              }
              return next;
            });
          }}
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
      <a
        href={buildChooseHref(currentQuestion)}
        style={{
          display: "inline-block",
          marginBottom: 10,
          textDecoration: "none",
          background: "#7e22ce",
          color: "#fff",
          fontWeight: 800,
          fontSize: 14,
          padding: "10px 14px",
          borderRadius: 9,
        }}
      >
        Choose This Package
      </a>

      <div
        style={{
          margin: "2px 0 10px",
          borderTop: "1px dashed #c084fc",
          opacity: 0.9,
        }}
      />

      <h3 style={{ margin: "0 0 6px", color: "#111827", fontSize: 17 }}>What&apos;s missing in love? ✨</h3>
      <p style={{ margin: "0 0 10px", color: "#581c87", fontWeight: 700, fontSize: 14 }}>💖 {nextQuestion}</p>
      <a
        href={buildChooseHref(nextQuestion)}
        style={{
          display: "inline-block",
          textDecoration: "none",
          background: "#7e22ce",
          color: "#fff",
          fontWeight: 800,
          fontSize: 14,
          padding: "10px 14px",
          borderRadius: 9,
        }}
      >
        Choose This Package
      </a>
    </article>
  );
}
