"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const ROTATE_SECONDS = 10;
const PRICE_VALUES_USD = [0, 1, 11, 21, 31, 41, 51, 61, 71, 81, 91, 101];
const DEFAULT_QUESTION = "Am I a naturally private person?";

const MOST_ASKED_QUESTIONS = [
  "Will my marriage improve this month?",
  "Will childbirth bring positive changes in my life this year?",
  "Will I get a better job offer in the next 90 days?",
  "Should I change my current business direction now?",
  "Will my relationship become stable this year?",
  "Is this the right time to move abroad?",
  "When will I get success in my life?",
  "When will I get emotional closure and forgiveness?",
  "What is my life purpose?",
  "When will I feel inner release from stress?",
  "Am I a naturally private person?",
  "Is my life partner private by nature?",
  "When will I make a strong new start?",
  "When will I relocate to another place?",
  "Should I focus on expansion now?",
  "Should I focus on competition now?",
  "Should I focus on communication now?",
  "Should I take a calculated risk now?",
  "How long will this testing phase continue?",
  "Was I tested heavily in the last five years?",
  "Will I overcome my major challenges in 2026?",
  "Am I naturally fascinating and magnetic?",
  "Will my life partner be fascinating and magnetic?",
  "When will I get married?",
  "What is the likely period for marriage?",
  "Will I get a promotion in the next 6 months?",
  "Will I get a stable job this year?",
  "Should I switch my job this year?",
  "Is this company right for my long-term growth?",
  "Will my income increase in 2026?",
  "When will my financial condition improve?",
  "Will my savings grow steadily this year?",
  "Will I clear my debts soon?",
  "Is this a good year to start investing?",
  "Should I start a new business this year?",
  "Will my business scale successfully?",
  "Should I partner with someone in business?",
  "Will my current business idea succeed?",
  "Is this the right time to rebrand my business?",
  "Will I receive support from mentors this year?",
  "Will I pass my upcoming exam?",
  "Will I get admission to my preferred college?",
  "Is this the right field of study for me?",
  "Will I perform better in interviews this year?",
  "Will I settle in a foreign country?",
  "Is relocation favorable for my career this year?",
  "Which city is best for my growth right now?",
  "Will moving improve my finances and peace?",
  "Will I buy my own house this year?",
  "Is this the right time to buy property?",
  "Will my property matter be resolved soon?",
  "When will I find true love?",
  "Will my current relationship become serious?",
  "Will I reconnect with my ex?",
  "Is this person my long-term partner?",
  "Will trust return in my relationship?",
  "Will misunderstandings in my relationship end soon?",
  "When will I meet my soulmate?",
  "Will family pressure affect my marriage decision?",
  "Will my family life become peaceful this year?",
  "Will conflicts at home reduce soon?",
  "How can I improve peace in my family environment?",
  "Will childbirth happen in a favorable period?",
  "Is this year supportive for childbirth planning?",
  "When is the best period for conception?",
  "Will my health improve in the coming months?",
  "Is my stress temporary or long-term?",
  "How can I recover my confidence quickly?",
  "Will my anxiety reduce this year?",
  "Is this the right time to focus on healing?",
  "Will I receive justice in this legal matter?",
  "Will my pending legal issue resolve this year?",
  "Will court outcomes favor me?",
  "Should I wait before taking legal action?",
  "Will I be recognized for my hard work soon?",
  "Is public visibility good for me now?",
  "Will my reputation improve this year?",
  "Will I build stronger communication skills soon?",
  "Am I entering a major transformation phase?",
  "What lesson am I meant to learn right now?",
  "Will my spiritual path become clearer this year?",
  "When will I feel mentally stable again?",
  "Will I finally get the breakthrough I need?",
  "What should I prioritize in the next 90 days?",
  "Is this year better for planning or action?",
  "Should I choose patience or speed right now?",
  "Will my luck improve after my next birthday?",
  "Will the next 3 months bring positive change?",
  "Will the next 6 months be better than the last year?",
  "What area of life needs my full focus now?",
  "Will I receive an unexpected opportunity soon?",
  "Will I achieve financial independence?",
  "When will my hard work start paying off?",
  "Will my communication with my partner improve?",
  "Should I rebuild this relationship or move on?",
  "Will distance affect my relationship long-term?",
  "Will I get closure from my past relationship?",
  "Will I become emotionally stronger in 2026?",
  "Will I successfully restart my career path?",
  "Will I find a better work environment soon?",
  "Will I receive support from destiny this year?",
  "When will I feel settled in life?",
  "Will I travel abroad for work soon?",
  "Will I relocate for marriage?",
  "Will I attract better people into my life?",
  "Will my confidence and charm increase this year?",
  "Will I win in a competitive exam?",
  "Will my side hustle become profitable?",
  "Will I need to upskill for better career growth?",
  "Should I change industries this year?",
  "Will my leadership abilities be recognized?",
  "Will this year bring a major turning point?",
  "When will I receive the clarity I am seeking?",
  "Will I be happier after relocation?",
  "Will I recover from recent setbacks quickly?",
  "Is this the right time to launch my project?",
  "Will a new partnership help my growth?",
  "Will my consistency bring long-term success?",
  "Will I get lucky in speculative opportunities?",
  "What is the right way for me to attract abundance?",
  "Will I have a stable and fulfilling married life?",
  "Will my life direction become clear this year?",
  "Will I overcome fear and take action soon?",
  "Will my next chapter be better than the previous one?",
  "Will I feel emotionally free and peaceful soon?",
  "Will I have a successful new beginning this year?",
  "Will I receive a major good news in the coming months?",
  "Is this the right year for me to level up in life?",
  "Will I achieve my top goal by the end of 2026?",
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
  const [currentIndex, setCurrentIndex] = useState(() => {
    const defaultIndex = MOST_ASKED_QUESTIONS.findIndex((q) => q === DEFAULT_QUESTION);
    return defaultIndex >= 0 ? defaultIndex : 0;
  });
  const [countdown, setCountdown] = useState(ROTATE_SECONDS);
  const [soundOn, setSoundOn] = useState(true);
  const [selectedUsdPrice, setSelectedUsdPrice] = useState(41);
  const audioContextRef = useRef(null);
  const motifIndexRef = useRef(0);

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
      const motifs = [
        {
          // Warm rising temple chime
          freqs: [196, 247, 311, 392],
          steps: [0, 0.07, 0.15, 0.23],
          types: ["sine", "triangle", "sine", "triangle"],
          swell: 0.085,
          tail: 0.44,
          glide: 1.02,
        },
        {
          // Deep descending gong-like pulse
          freqs: [392, 330, 262, 196],
          steps: [0, 0.1, 0.21, 0.34],
          types: ["triangle", "triangle", "sine", "sine"],
          swell: 0.1,
          tail: 0.52,
          glide: 0.985,
        },
        {
          // Bright celestial sparkle
          freqs: [523, 659, 784, 659, 523],
          steps: [0, 0.05, 0.1, 0.16, 0.24],
          types: ["sine", "sine", "triangle", "sine", "triangle"],
          swell: 0.075,
          tail: 0.33,
          glide: 1.03,
        },
        {
          // Mystic drone + soft bell accents
          freqs: [146, 220, 146, 277, 330],
          steps: [0, 0.12, 0.2, 0.34, 0.48],
          types: ["triangle", "sine", "triangle", "sine", "triangle"],
          swell: 0.095,
          tail: 0.58,
          glide: 1.01,
        },
      ];

      const selectedMotif = motifs[motifIndexRef.current % motifs.length];
      motifIndexRef.current += 1;

      selectedMotif.freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = selectedMotif.types[idx] || "triangle";
        const start = now + (selectedMotif.steps[idx] || idx * 0.06);
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * (selectedMotif.glide || 1.02), start + 0.2);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(selectedMotif.swell, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + (selectedMotif.tail || 0.38));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + (selectedMotif.tail || 0.38));
      });
    } catch {
      // Ignore audio errors (browser policy/device restrictions).
    }
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCurrentIndex((idx) => (idx + 1) % MOST_ASKED_QUESTIONS.length);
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
  const displayCountdown = Math.max(1, countdown);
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
        boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        height: "100%",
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

      <div style={{ minHeight: 150, display: "flex", flexDirection: "column" }}>
        <p style={{ margin: "0 0 5px", color: "#6b21a8", fontWeight: 800, fontSize: 12 }}>
          Most asked astrology questions
        </p>
        <h3 style={{ margin: "0 0 6px", color: "#111827", fontSize: 17, minHeight: 24 }}>What's bothering you most? ✨</h3>

        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8, flexWrap: "nowrap", minHeight: 30 }}>
          <span style={{ color: "#86198f", fontWeight: 700, fontSize: 13 }}>{displayCountdown}s</span>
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
            height: 42,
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
            margin: "0 0 6px",
            color: "#6b21a8",
            fontSize: 13,
            height: 18,
            lineHeight: 1.35,
            display: "-webkit-box",
            WebkitLineClamp: 1,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
        Want another? Wait {displayCountdown}s.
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
    </article>
  );
}
