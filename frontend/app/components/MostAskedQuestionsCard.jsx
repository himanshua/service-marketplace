"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const ROTATE_SECONDS = 10;
const PRICE_VALUES_USD = [0, 1, 11, 21, 31, 41, 51, 61, 71, 81, 91, 101];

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

function pickNextPrice(prev) {
  const pool = PRICE_VALUES_USD.filter((v) => v !== prev);
  if (!pool.length) return prev;
  return pool[Math.floor(Math.random() * pool.length)];
}

function formatUsd(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(value);
}

export default function MostAskedQuestionsCard({ currency = "USD", usdToCurrencyRates = {} }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [countdown, setCountdown] = useState(ROTATE_SECONDS);
  const [soundOn, setSoundOn] = useState(true);
  const [selectedUsdPrice, setSelectedUsdPrice] = useState(21);
  const audioContextRef = useRef(null);
  const cycleRef = useRef(0);

  const localRate = useMemo(() => {
    const n = Number(usdToCurrencyRates?.[currency]);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }, [usdToCurrencyRates, currency]);

  const localPriceDisplay = useMemo(() => {
    if (currency === "USD") return "";
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: currency === "JPY" ? 0 : 2,
        minimumFractionDigits: currency === "JPY" ? 0 : 2,
      }).format(selectedUsdPrice * localRate);
    } catch {
      return "";
    }
  }, [currency, selectedUsdPrice, localRate]);

  const effectivePriceDisplay = useMemo(() => {
    const usd = formatUsd(selectedUsdPrice);
    if (currency === "USD" || !localPriceDisplay) return usd;
    return `${usd} (~${localPriceDisplay})`;
  }, [selectedUsdPrice, currency, localPriceDisplay]);

  const ensureAudioContext = () => {
    if (typeof window === "undefined") return null;
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioContextRef.current = new AudioContextClass();
    }
    return audioContextRef.current;
  };

  const playRotationBeep = async () => {
    if (!soundOn) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        await ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const motif = cycleRef.current % 4;
      const motifs = [
        [196, 247, 294, 392],
        [174, 220, 261, 349],
        [207, 261, 311, 415],
        [185, 233, 277, 370],
      ];
      const freqs = motifs[motif];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        const start = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.035, start + 0.18);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.09, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    } catch {
      // Ignore audio errors (browser policy/device restrictions).
    }
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 0) {
          setCurrentIndex((idx) => (idx + 1) % MOST_ASKED_QUESTIONS.length);
          cycleRef.current += 1;
          setSelectedUsdPrice((v) => pickNextPrice(v));
          void playRotationBeep();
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
    params.set("selectedQuestion", questionText);
    params.set("selectedPriceUsd", String(selectedUsdPrice));
    params.set("selectedPriceDisplay", effectivePriceDisplay);
    params.set(
      "question",
      `Selected question: ${questionText}\nSelected price: ${effectivePriceDisplay}${currency !== "USD" ? ` (USD ${formatUsd(selectedUsdPrice)})` : ""}`
    );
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

      <div style={{ height: 165, overflow: "hidden" }}>
        <h3 style={{ margin: "0 0 6px", color: "#111827", fontSize: 17, minHeight: 24 }}>What's bothering you most? ✨</h3>

        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8, flexWrap: "nowrap", minHeight: 30 }}>
          <span style={{ color: "#86198f", fontWeight: 700, fontSize: 13 }}>⏳{countdown}</span>
          <span
            style={{
              color: "#5b21b6",
              fontWeight: 800,
              fontSize: 12,
              background: "#ede9fe",
              border: "1px solid #c4b5fd",
              borderRadius: 999,
              padding: "3px 8px",
              whiteSpace: "nowrap",
            }}
          >
            {effectivePriceDisplay}
          </span>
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
                  setTimeout(() => {
                    void playRotationBeep();
                  }, 0);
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
              whiteSpace: "nowrap",
            }}
          >
            {soundOn ? "🔊 Sound on" : "🔈 Sound off"}
          </button>
        </div>

        <p
          style={{
            margin: "0 0 6px",
            color: "#581c87",
            fontWeight: 800,
            fontSize: 15,
            minHeight: 42,
            lineHeight: 1.35,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          ✨ {currentQuestion}
        </p>
        <p
          style={{
            margin: "0 0 8px",
            color: "#6b21a8",
            fontSize: 13,
            minHeight: 34,
            lineHeight: 1.35,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          Ask this now, or wait {countdown} seconds for the next idea.
        </p>
      </div>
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
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8, flexWrap: "wrap" }}>
        <span style={{ color: "#86198f", fontWeight: 700, fontSize: 13 }}>⏳{countdown}</span>
        <span
          style={{
            color: "#5b21b6",
            fontWeight: 800,
            fontSize: 13,
            background: "#ede9fe",
            border: "1px solid #c4b5fd",
            borderRadius: 999,
            padding: "3px 8px",
          }}
        >
          {effectivePriceDisplay}
        </span>
        <span
          style={{
            border: "1px solid #d8b4fe",
            background: "#fff",
            color: "#6b21a8",
            borderRadius: 999,
            padding: "4px 8px",
            fontWeight: 700,
            fontSize: 12,
          }}
        >
          {soundOn ? "🔊 Sound on" : "🔈 Sound off"}
        </span>
      </div>
      <p style={{ margin: "0 0 6px", color: "#581c87", fontWeight: 700, fontSize: 14 }}>💖 {nextQuestion}</p>
      <p style={{ margin: "0 0 10px", color: "#6b21a8", fontSize: 12, fontWeight: 700 }}>
        Selected value: {effectivePriceDisplay}
      </p>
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
