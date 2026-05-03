"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import Link from "next/link";
import "../profile/profile.css";
import "../globals.css";
import { FIVERR_REVIEW_SAMPLES, NEBULA_REVIEW_SAMPLES, REVIEWS } from "./reviews";
import { HomeRow } from "../components/HomeRow";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";
const NEBULA_PROFILE_URL = "https://www.asknebula.com/app/expert/927d1789-984b-48a1-8e65-a74a6239d955";
const FIVERR_PROFILE_URL = "https://www.fiverr.com/himanshutiwari";
const DIRECT_EMAIL = "himanshu@aheadterra.com";
const DIRECT_WHATSAPP = "9336254564";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const PHONE_REGEX = /^\+?[0-9\s-]{7,}$/;
const ASTROLOGER_PIN = "336633";
const ASTRO_STATUS_STORAGE_KEY = "astrobhai-live-status";
const ROTATION_SECONDS = 10;
const BASE_QUESTION_PROMPTS = [
  "When will I get married?",
  "Will I get married this 2026?",
  "Will my ex contact me again?",
  "Is my current city my best city or I move to new city or country?",
  "Is this person right for me?",
  "Will I get my own house in 2026?",
  "Will I get a better job this year?",
  "When will my financial situation improve?",
  "Is this relationship right for me?",
  "Will I settle abroad?",
  "When will I get stability in career?",
  "Should I start my own business now?",
  "Will my love life improve this year?",
  "Will I find true love soon?",
  "Will my relationship become stable this year?",
  "When will I meet my life partner?",
  "Will my current job give me growth in 2026?",
  "Should I change city this year?",
  "Will my business profits improve this year?",
  "Which city is best for my career as per astrology?",
  "Which country is most supportive for my growth as per astrocartography?",
  "Is this location lucky for my success and peace?",
  "What is the best muhurat for childbirth?",
  "What is the best muhurat for a C-section delivery?",
  "Is this year favorable for childbirth?",
  "When are strong chances of childbirth in my chart?",
  "Which city is best for childbirth and family peace?",
  "What is the best muhurat to move to a new home?",
  "Which location supports love, marriage, and emotional harmony?",
  "When will I get success in life?",
  "When will I get closure and forgiveness?",
  "What is my life purpose?",
  "When will I feel release from this pressure?",
  "Am I a private person by nature?",
  "Will my partner be a private person?",
  "When will I make a strong fresh start?",
  "When will I move to another place?",
  "Should I focus on expansion right now?",
  "Should I focus on competition right now?",
  "Should I focus on communication right now?",
  "Should I take a risk now or wait?",
  "How long will this testing phase continue for me?",
  "Was I under heavy testing in the last five years?",
  "Will I overcome my key struggle in 2026?",
  "Am I naturally fascinating to people?",
  "Will my partner be naturally fascinating?",
  "When will I become emotionally free from the past?",
  "Will I receive a better job offer in the next 90 days?",
  "Will I need to improve my communication style for success?",
];
const QUESTION_AREAS = [
  "love life",
  "marriage",
  "relationship",
  "career",
  "job",
  "business",
  "finances",
  "health",
  "family peace",
  "study",
  "travel",
  "property",
  "house purchase",
  "abroad settlement",
  "personal growth",
];
const QUESTION_TIMES = [
  "this month",
  "in the next 3 months",
  "in the next 6 months",
  "this year",
  "in 2026",
  "soon",
  "before year end",
  "in the coming weeks",
];

const ASTROCARTOGRAPHY_PROMPTS = [
  "Which city is best for my career as per astrocartography?",
  "Which country supports my finances and stability the most?",
  "Should I stay in my current city or move abroad?",
  "Which location is best for my marriage prospects?",
  "Which place brings me better peace of mind and health?",
  "Is my current city aligned with my birth chart energy?",
  "Which city line in my chart is best for business success?",
  "Will relocating improve my overall luck this year?",
  "What is the best direction for relocation as per my chart?",
  "Which location is best for long-term family happiness?",
];

const CHILDBIRTH_PROMPTS = [
  "When are strong childbirth chances in my birth chart?",
  "Is this year favorable for childbirth in my chart?",
  "When is the best period for conception as per astrology?",
  "What planetary factors are affecting childbirth timing?",
  "Will there be delays in childbirth, and how long?",
  "Is this a favorable time to plan a baby?",
  "How can we improve childbirth prospects astrologically?",
  "Which months are best for childbirth planning?",
  "What does my chart say about first child timing?",
  "Will childbirth bring positive changes in my life this year?",
];

const MUHURAT_LOCATION_PROMPTS = [
  "What is the best muhurat for childbirth?",
  "What is the best muhurat for a C-section delivery?",
  "What is the best muhurat for moving to a new city?",
  "What is the best muhurat for house shifting?",
  "What is the best muhurat for buying a new house?",
  "What is the best muhurat for starting a business in a new location?",
  "Which date and time are best for relocation as per my chart?",
  "What is the best muhurat for long-distance travel?",
  "What is the best muhurat for marriage registration and relocation?",
  "Which location and muhurat combination is best for success?",
];

function normalizePromptGrammar(input) {
  let text = String(input || "").trim();
  if (!text) return "";

  const replacements = [
    [/\bmy best city\b/gi, "the best city"],
    [/\bor I move to new city or country\b/gi, "or should I move to a new city or country"],
    [/\bmove to new city\b/gi, "move to a new city"],
    [/\bmuhurat location astrology\b/gi, "muhurat and location astrology"],
  ];

  replacements.forEach(([pattern, value]) => {
    text = text.replace(pattern, value);
  });

  text = text.replace(/\s+/g, " ").trim();

  if (!/[?.!]$/.test(text)) {
    text = `${text}?`;
  }

  text = text[0].toUpperCase() + text.slice(1);
  return text;
}

function buildQuestionPool() {
  const generated = [];

  for (const area of QUESTION_AREAS) {
    for (const time of QUESTION_TIMES) {
      generated.push(`Will my ${area} improve ${time}?`);
      generated.push(`When will I get clarity in ${area} ${time}?`);
      generated.push(`Should I focus on ${area} ${time}?`);
    }
  }

  const merged = [
    ...BASE_QUESTION_PROMPTS,
    ...ASTROCARTOGRAPHY_PROMPTS,
    ...CHILDBIRTH_PROMPTS,
    ...MUHURAT_LOCATION_PROMPTS,
    ...generated,
  ];

  return Array.from(new Set(merged.map(normalizePromptGrammar).filter(Boolean)));
}

function pickRandomPrompts(pool, count, current = []) {
  if (!Array.isArray(pool) || pool.length === 0) return [];
  if (pool.length <= count) return [...pool];

  const available = pool.filter((item) => !current.includes(item));
  const source = available.length >= count ? available : pool;
  const shuffled = [...source].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

const QUICK_QUESTION_PROMPTS = buildQuestionPool();

const PROMPT_STYLE_VARIANTS = [
  {
    background: "linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)",
    border: "1px solid #fbcfe8",
    textColor: "#9f1239",
    hintColor: "#7a1736",
    shadow: "0 6px 16px rgba(159, 18, 57, 0.08)",
    fontSize: 14,
    emoji: "💖",
  },
  {
    background: "linear-gradient(135deg, #ecfeff 0%, #e0f2fe 100%)",
    border: "1px solid #bae6fd",
    textColor: "#0c4a6e",
    hintColor: "#075985",
    shadow: "0 6px 16px rgba(14, 116, 144, 0.08)",
    fontSize: 14,
    emoji: "🔮",
  },
  {
    background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
    border: "1px solid #fde68a",
    textColor: "#92400e",
    hintColor: "#78350f",
    shadow: "0 6px 16px rgba(146, 64, 14, 0.08)",
    fontSize: 15,
    emoji: "✨",
  },
  {
    background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
    border: "1px solid #bbf7d0",
    textColor: "#166534",
    hintColor: "#14532d",
    shadow: "0 6px 16px rgba(22, 101, 52, 0.08)",
    fontSize: 14,
    emoji: "🌿",
  },
  {
    background: "linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)",
    border: "1px solid #ddd6fe",
    textColor: "#5b21b6",
    hintColor: "#4c1d95",
    shadow: "0 6px 16px rgba(91, 33, 182, 0.08)",
    fontSize: 15,
    emoji: "🌙",
  },
];

function getPromptCategory(prompt) {
  const text = String(prompt || "").toLowerCase();
  if (/love|marriage|relationship|ex|partner/.test(text)) return "love";
  if (/money|financial|finances|business|profit/.test(text)) return "money";
  if (/career|job|study|growth/.test(text)) return "career";
  if (/property|house|home/.test(text)) return "property";
  if (/abroad|travel|city/.test(text)) return "travel";
  return "general";
}

function playCategoryTone(audioCtxRef, category, enabled) {
  if (typeof window === "undefined") return;
  if (!enabled) return;

  const toneMap = {
    love: [493.88, 587.33, 739.99, 880.0],
    money: [293.66, 369.99, 440.0, 554.37],
    career: [349.23, 440.0, 523.25, 659.25],
    property: [261.63, 329.63, 392.0, 493.88],
    travel: [392.0, 493.88, 587.33, 783.99],
    general: [329.63, 415.3, 523.25, 659.25],
  };

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContextClass();
    }

    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const freqs = toneMap[category] || toneMap.general;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.4, now);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 2400;
    lowpass.Q.value = 0.8;

    master.connect(lowpass);
    lowpass.connect(ctx.destination);

    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.1;

      const oscMain = ctx.createOscillator();
      const gainMain = ctx.createGain();
      oscMain.type = "sine";
      oscMain.frequency.value = freq;
      gainMain.gain.setValueAtTime(0.0001, start);
      gainMain.gain.exponentialRampToValueAtTime(0.012, start + 0.03);
      gainMain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      oscMain.connect(gainMain);
      gainMain.connect(master);

      const oscLayer = ctx.createOscillator();
      const gainLayer = ctx.createGain();
      oscLayer.type = "triangle";
      oscLayer.frequency.value = freq * 1.5;
      oscLayer.detune.value = idx % 2 === 0 ? 5 : -5;
      gainLayer.gain.setValueAtTime(0.0001, start);
      gainLayer.gain.exponentialRampToValueAtTime(0.006, start + 0.02);
      gainLayer.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      oscLayer.connect(gainLayer);
      gainLayer.connect(master);

      oscMain.start(start);
      oscMain.stop(start + 0.18);
      oscLayer.start(start);
      oscLayer.stop(start + 0.16);
    });
  } catch {
    // ignore audio issues on restricted browsers
  }
}

function buildPromptStyles(prompts) {
  const styles = {};
  const variants = [...PROMPT_STYLE_VARIANTS].sort(() => Math.random() - 0.5);
  prompts.forEach((prompt, index) => {
    styles[prompt] = variants[index % variants.length];
  });
  return styles;
}

const LOVE_FOCUS_PROMPTS = [
  "When will I get married?",
  "Will my ex contact me again?",
  "Is this relationship right for me?",
  "Will my love life improve this year?",
  "Will I find true love soon?",
];

function anonymizeReviewerName(rawName) {
  const name = String(rawName || "").trim();
  if (!name) return "Anonymous";
  if (name.length <= 2) return name;
  if (name.includes(" ")) {
    const parts = name.split(/\s+/g).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}. ${parts[parts.length - 1][0]}.`;
    return `${name[0]}.`;
  }
  if (/\d/.test(name) || /[_-]/.test(name)) {
    const head = name.slice(0, 2);
    const tail = name.slice(-2);
    return `${head}…${tail}`;
  }
  return `${name[0]}.`;
}

function formatRating(value) {
  const n = Number(value);
  if (Number.isFinite(n)) return n % 1 === 0 ? String(n.toFixed(0)) : String(n.toFixed(1));
  return "";
}

function formatStars(value, maxStars = 5) {
  const n = Number(value);
  if (!Number.isFinite(n)) return { text: "", label: "" };
  const filled = Math.max(0, Math.min(maxStars, Math.round(n)));
  const empty = Math.max(0, maxStars - filled);
  const numeric = formatRating(n) || String(n);
  return {
    text: `${"⭐".repeat(filled)}${"☆".repeat(empty)}`,
    label: `${numeric} out of ${maxStars} stars`,
  };
}

export default function AstrobhaiClient() {
  const { data: session, status } = useSession();
  const isLoggedIn = status === "authenticated";

  const sessionName = useMemo(() => (session?.user?.name ? String(session.user.name) : ""), [session]);
  const sessionEmail = useMemo(() => (session?.user?.email ? String(session.user.email) : ""), [session]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [question, setQuestion] = useState("");
  const [rotatingPrompts, setRotatingPrompts] = useState(() => pickRandomPrompts(QUICK_QUESTION_PROMPTS, 2));
  const [promptStyles, setPromptStyles] = useState(() => buildPromptStyles(pickRandomPrompts(QUICK_QUESTION_PROMPTS, 2)));
  const [questionCountdown, setQuestionCountdown] = useState(ROTATION_SECONDS);
  const [questionCycle, setQuestionCycle] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [statusUpdatedAt, setStatusUpdatedAt] = useState("");
  const [astrologerModeOpen, setAstrologerModeOpen] = useState(false);
  const [astrologerPin, setAstrologerPin] = useState("");
  const [astrologerModeError, setAstrologerModeError] = useState("");
  const questionRef = useRef(null);
  const audioCtxRef = useRef(null);
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (!isLoggedIn) return;
    if (sessionName) {
      setName((current) => (String(current || "").trim() ? current : sessionName));
    }
    if (sessionEmail) {
      setEmail((current) => (String(current || "").trim() ? current : sessionEmail));
    }
  }, [isLoggedIn, sessionName, sessionEmail]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(ASTRO_STATUS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed?.isAvailable === "boolean") {
        setIsAvailable(parsed.isAvailable);
      }
      if (parsed?.updatedAt) {
        setStatusUpdatedAt(String(parsed.updatedAt));
      }
    } catch {
      // ignore invalid local storage payload
    }
  }, []);

  useEffect(() => {
    setRotatingPrompts((current) => {
      const next = pickRandomPrompts(QUICK_QUESTION_PROMPTS, 2, current);
      setPromptStyles(buildPromptStyles(next));
      playCategoryTone(audioCtxRef, getPromptCategory(next[0]), soundEnabledRef.current);
      setQuestionCycle((prev) => prev + 1);
      return next;
    });
    setQuestionCountdown(ROTATION_SECONDS);

    const intervalId = setInterval(() => {
      setQuestionCountdown((prev) => {
        if (prev <= 1) {
          setRotatingPrompts((current) => {
            const next = pickRandomPrompts(QUICK_QUESTION_PROMPTS, 2, current);
            setPromptStyles(buildPromptStyles(next));
            playCategoryTone(audioCtxRef, getPromptCategory(next[0]), soundEnabledRef.current);
            setQuestionCycle((prev) => prev + 1);
            return next;
          });
          return ROTATION_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, []);

  function setAvailability(nextAvailability) {
    const pin = String(astrologerPin || "").trim();
    if (pin !== ASTROLOGER_PIN) {
      setAstrologerModeError("Invalid PIN. Please enter the correct PIN.");
      return;
    }

    const updatedAt = new Date().toLocaleString();
    setIsAvailable(Boolean(nextAvailability));
    setStatusUpdatedAt(updatedAt);
    setAstrologerModeError("");
    setAstrologerPin("");

    if (typeof window !== "undefined") {
      localStorage.setItem(
        ASTRO_STATUS_STORAGE_KEY,
        JSON.stringify({ isAvailable: Boolean(nextAvailability), updatedAt })
      );
    }
  }

  function startLiveChatNow() {
    if (typeof window !== "undefined") {
      const target = document.getElementById("start-chat");
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setTimeout(() => questionRef.current?.focus?.(), 150);
    if (isAvailable) {
      setNotice("Welcome! I am online and happy to welcome you.");
    }
  }

  function applyQuestionPrompt(prompt) {
    const text = String(prompt || "").trim();
    if (!text) return;
    setQuestion(text);
    if (typeof window !== "undefined") {
      const target = document.getElementById("start-chat");
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setTimeout(() => questionRef.current?.focus?.(), 120);
  }

  function sendPromptOnWhatsApp(prompt) {
    const text = String(prompt || "").trim();
    if (!text) return;

    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim();
    const cleanPhone = String(phone || "").trim();
    const lines = [
      "Hi Himanshu, I have a question:",
      text,
      "",
      `Name: ${cleanName || "Not provided"}`,
      `Email: ${cleanEmail || "Not provided"}`,
      `Phone: ${cleanPhone || "Not provided"}`,
    ];

    const url = `https://wa.me/91${DIRECT_WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`;
    if (typeof window !== "undefined") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    setNotice("Opening WhatsApp with your selected question.");
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim();
    const cleanPhone = String(phone || "").trim();
    const cleanQuestion = String(question || "").trim();
    const hasValidEmail = cleanEmail ? EMAIL_REGEX.test(cleanEmail) : false;
    const hasValidPhone = cleanPhone ? PHONE_REGEX.test(cleanPhone) : false;

    if (!cleanName || cleanName.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (cleanEmail && !hasValidEmail) {
      setError("Please enter a valid email.");
      return;
    }
    if (cleanPhone && !hasValidPhone) {
      setError("Please enter a valid WhatsApp/phone number.");
      return;
    }
    if (!hasValidEmail && !hasValidPhone) {
      setError("Please provide either email or WhatsApp/phone so I can reply.");
      return;
    }
    if (!cleanQuestion || cleanQuestion.length < 10) {
      setError("Please write your question (at least 10 characters). ");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType: "psychic",
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          message: cleanQuestion,
          sourceUrl: typeof window !== "undefined" ? window.location.href : "https://aheadterra.com/astrobhai",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Unable to send your message right now. Please try again.");
        return;
      }

      const baseNotice = data?.message || "Thanks! Your message was sent.";
      setNotice(isAvailable ? `${baseNotice} Welcome! I am online and happy to welcome you.` : baseNotice);
      setQuestion("");
      if (!isLoggedIn) {
        setName("");
        setEmail("");
      }
      setPhone("");
    } catch (err) {
      console.error("Astrobhai lead submit failed", err);
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <style jsx global>{`
        @keyframes astroSlideSwap {
          0% {
            opacity: 0;
            transform: translateY(14px) scale(0.985);
            filter: blur(1px);
          }
          55% {
            opacity: 1;
            transform: translateY(-2px) scale(1.005);
            filter: blur(0);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }
      `}</style>
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0, rowGap: 18 }}>
        <HomeRow
          id="astrobhai-hero"
          imgSrc="/images/Ganesha1.JPG"
          imgAlt="Astrobhai — Himanshu Tiwari"
          leftColWidth={320}
          leftContent={
            <div style={{ display: "grid", gap: 10, width: "100%" }}>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <a
                  href="/images/VID-1.mp4"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "10px 14px",
                    borderRadius: 10,
                    border: "1px solid #0d47a1",
                    background: "#0d47a1",
                    color: "#fff",
                    textDecoration: "none",
                    fontWeight: 900,
                    fontSize: 13,
                    boxShadow: "0 5px 14px rgba(13, 71, 161, 0.2)",
                  }}
                >
                  Play intro video
                </a>
                <a
                  href="/images/astrobhai.JPG"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "10px 14px",
                    borderRadius: 10,
                    border: "1px solid #cbd6e2",
                    background: "#fff",
                    color: "#0d47a1",
                    textDecoration: "none",
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  Open profile photo
                </a>
              </div>
            </div>
          }
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h1 style={{ margin: 0, fontSize: 34, letterSpacing: "0.01em", lineHeight: 1.2 }}>
              Himanshu Tiwari • Psychic • Tarot • Astrology
            </h1>

            <div
              style={{
                padding: "8px 10px",
                borderRadius: 10,
                border: isAvailable ? "1px solid #b7e4c7" : "1px solid #f7d8a8",
                background: isAvailable ? "#f0fdf4" : "#fff7ed",
                color: isAvailable ? "#14532d" : "#7c2d12",
                fontWeight: 800,
                fontSize: 14,
                whiteSpace: "normal",
                overflowWrap: "anywhere",
                wordBreak: "break-word",
                lineHeight: 1.45,
              }}
            >
              {isAvailable ? "Online" : "Offline"} • Love &amp; Relationship expert • Formerly on Nebula (asknebula.com) as Astrobhai • Himanshu is currently {isAvailable ? "Online" : "Offline"}
            </div>

            <div style={{ color: "#1f2a44", lineHeight: 1.55, maxWidth: "100%", width: "100%" }}>
              <div style={{ marginBottom: 8, color: isAvailable ? "#1f2a44" : "#7c2d12", fontSize: 14, fontWeight: isAvailable ? 500 : 700 }}>
                {!isAvailable ? "You can still send your question, and I usually reply quickly. " : ""}
                Contact: <a href={`https://wa.me/91${DIRECT_WHATSAPP}`} target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>WhatsApp {DIRECT_WHATSAPP}</a> or <a href={`mailto:${DIRECT_EMAIL}`} style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>{DIRECT_EMAIL}</a> or use the form below.
              </div>

              <div id="start-chat" style={{ marginBottom: 8, padding: "10px 12px", borderRadius: 12, border: "1px solid #dbe4ef", background: "#fcfdff", width: "100%", maxWidth: "100%", minWidth: 0, boxSizing: "border-box", overflowX: "hidden" }}>
                <div style={{ marginTop: 0, marginBottom: 8, color: "#4a6071", lineHeight: 1.5, fontSize: 14, overflowWrap: "anywhere", wordBreak: "break-word" }}>
                  <strong style={{ color: "#1f2a44" }}>Ask your question:</strong> Enter your name + email, send your question, and I’ll reply quickly; you can also continue with Google to auto-fill{!isLoggedIn ? " via " : "."}
                  {!isLoggedIn ? (
                    <button
                      type="button"
                      onClick={() => signIn("google", { callbackUrl: "/astrobhai" })}
                      style={{
                        display: "inline-block",
                        alignItems: "center",
                        gap: 6,
                        background: "transparent",
                        border: "none",
                        padding: 0,
                        color: "#1976d2",
                        textDecoration: "underline",
                        cursor: "pointer",
                        fontWeight: 800,
                        verticalAlign: "baseline",
                        whiteSpace: "normal",
                        maxWidth: "100%",
                      }}
                    >
                      continue with Google
                    </button>
                  ) : null}
                </div>

                <form onSubmit={submit} style={{ marginTop: 0, display: "grid", gap: 10, width: "100%", minWidth: 0, maxWidth: 900 }}>
                  <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #dbe4ef", background: "#fff", width: "100%", minWidth: 0, boxSizing: "border-box", overflowX: "hidden" }}>
                    <div style={{ fontWeight: 900, color: "#1f2a44", marginBottom: 6, wordBreak: "break-word", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span>What&apos;s bothering you most? ✨</span>
                      <span style={{ fontSize: 12, color: "#1f2a44", border: "1px solid #f5d0fe", borderRadius: 999, padding: "1px 8px", background: "linear-gradient(90deg, #fde68a 0%, #fbcfe8 50%, #bfdbfe 100%)" }}>
                        ⏳{questionCountdown}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSoundEnabled((prev) => !prev)}
                        style={{
                          fontSize: 12,
                          borderRadius: 999,
                          border: "1px solid #cbd6e2",
                          background: soundEnabled ? "#e7f7ef" : "#f8fafc",
                          color: soundEnabled ? "#166534" : "#475569",
                          fontWeight: 800,
                          padding: "2px 8px",
                          cursor: "pointer",
                        }}
                        aria-label={soundEnabled ? "Mute question sounds" : "Unmute question sounds"}
                      >
                        {soundEnabled ? "🔊 Sound on" : "🔇 Sound off"}
                      </button>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 8, width: "100%", minWidth: 0 }}>
                      {rotatingPrompts.map((prompt, index) => (
                        (() => {
                          const visualStyle = promptStyles[prompt] || PROMPT_STYLE_VARIANTS[0];
                          return (
                        <div
                          key={`${prompt}-${questionCycle}-${index}`}
                          style={{
                            display: "grid",
                            gap: 6,
                            padding: "8px",
                            borderRadius: 10,
                            border: visualStyle.border,
                            background: visualStyle.background,
                            boxShadow: visualStyle.shadow,
                            minWidth: 0,
                            animation: `astroSlideSwap 560ms cubic-bezier(0.22, 1, 0.36, 1) ${index * 100}ms both`,
                          }}
                        >
                          <span
                            style={{
                              color: visualStyle.textColor,
                              fontWeight: 900,
                              fontSize: visualStyle.fontSize,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {visualStyle.emoji} {prompt}
                          </span>
                          <div style={{ fontSize: 12, color: visualStyle.hintColor, fontWeight: 700 }}>
                            Ask this now, or wait {questionCountdown} seconds for the next idea.
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 6, width: "100%", minWidth: 0 }}>
                            <button
                              type="button"
                              onClick={() => applyQuestionPrompt(prompt)}
                              style={{
                                padding: "6px 9px",
                                borderRadius: 999,
                                border: "1px solid #0d47a1",
                                background: "#0d47a1",
                                color: "#fff",
                                fontWeight: 800,
                                fontSize: 12,
                                cursor: "pointer",
                                whiteSpace: "normal",
                                textAlign: "center",
                                width: "100%",
                                minWidth: 0,
                              }}
                            >
                              📝 Ask on Terra form
                            </button>
                            <button
                              type="button"
                              onClick={() => sendPromptOnWhatsApp(prompt)}
                              style={{
                                padding: "6px 9px",
                                borderRadius: 999,
                                border: "1px solid #16a34a",
                                background: "#16a34a",
                                color: "#fff",
                                fontWeight: 800,
                                fontSize: 12,
                                cursor: "pointer",
                                whiteSpace: "normal",
                                textAlign: "center",
                                width: "100%",
                                minWidth: 0,
                              }}
                            >
                              💬 Ask via WhatsApp
                            </button>
                          </div>
                        </div>
                          );
                        })()
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, width: "100%" }}>
                    <input
                      aria-label="Your name"
                      name="name"
                      autoComplete="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      style={{
                        padding: "10px 12px",
                        borderRadius: 10,
                        border: "1px solid #cbd6e2",
                        outline: "none",
                        width: "100%",
                        minWidth: 0,
                        boxSizing: "border-box",
                      }}
                    />

                    <input
                      aria-label="Email"
                      name="email"
                      autoComplete="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email"
                      inputMode="email"
                      style={{
                        padding: "10px 12px",
                        borderRadius: 10,
                        border: "1px solid #cbd6e2",
                        outline: "none",
                        width: "100%",
                        minWidth: 0,
                        boxSizing: "border-box",
                      }}
                    />

                    <input
                      aria-label="WhatsApp / phone"
                      name="tel"
                      autoComplete="tel"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="WhatsApp or phone"
                      inputMode="tel"
                      style={{
                        padding: "10px 12px",
                        borderRadius: 10,
                        border: "1px solid #cbd6e2",
                        outline: "none",
                        width: "100%",
                        minWidth: 0,
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                  <div style={{ color: "#4a6071", fontSize: 12, marginTop: -2 }}>
                    Provide at least one contact method: email or WhatsApp/phone.
                  </div>
                  <div style={{ color: "#4a6071", fontSize: 12, marginTop: -6 }}>
                    Use a suggested question above, or ask your own.
                  </div>

                  <label style={{ display: "grid", gap: 6 }}>
                    <span style={{ fontWeight: 800, color: "#1f2a44" }}>Your question</span>
                    <input
                      ref={questionRef}
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="Will my ex contact me again?"
                      style={{
                        padding: "8px 10px",
                        borderRadius: 10,
                        border: "1px solid #cbd6e2",
                        outline: "none",
                      }}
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

                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        padding: "12px 18px",
                        borderRadius: 999,
                        border: "1px solid #0d47a1",
                        background: submitting ? "#0d47a1cc" : "#0d47a1",
                        color: "#fff",
                        fontWeight: 950,
                        cursor: submitting ? "not-allowed" : "pointer",
                      }}
                    >
                      {submitting ? "Sending..." : "Send question"}
                    </button>

                    <span style={{ color: "#4a6071", fontSize: 14 }}>
                      Prefer Fiverr?{" "}
                      <a
                        href="https://www.fiverr.com/himanshutiwari"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                      >
                        Message me there
                      </a>
                      .
                    </span>
                  </div>
                </form>
              </div>

              <p style={{ margin: 0, fontSize: 14 }}>
                If you found me on Nebula: you can now connect with me directly here. I’ve handled <strong>thousands of private chat sessions</strong> over the years.
              </p>
              <p style={{ margin: "8px 0 0 0", fontSize: 13, color: "#4a6071" }}>
                AheadTerra is independent and not affiliated with or endorsed by Nebula.
              </p>
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setAstrologerModeOpen((prev) => !prev)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "12px 18px",
                  borderRadius: 999,
                  background: "#fff",
                  color: "#0d47a1",
                  textDecoration: "none",
                  fontWeight: 900,
                  border: "1px solid #cbd6e2",
                  cursor: "pointer",
                }}
              >
                {astrologerModeOpen ? "Hide Astrologer Mode" : "Astrologer Mode (PIN)"}
              </button>
              <a
                href="#start-chat"
                onClick={(e) => {
                  e.preventDefault();
                  startLiveChatNow();
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "12px 18px",
                  borderRadius: 999,
                  background: "#0d47a1",
                  color: "#fff",
                  textDecoration: "none",
                  fontWeight: 900,
                  border: "1px solid #0d47a1",
                }}
              >
                Start chat
              </a>
              <a
                href={FIVERR_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "12px 18px",
                  borderRadius: 999,
                  background: "#fff",
                  color: "#0d47a1",
                  textDecoration: "none",
                  fontWeight: 900,
                  border: "1px solid #cbd6e2",
                }}
              >
                Fiverr profile
              </a>
              <a
                href={NEBULA_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "12px 18px",
                  borderRadius: 999,
                  background: "#fff",
                  color: "#0d47a1",
                  textDecoration: "none",
                  fontWeight: 900,
                  border: "1px solid #cbd6e2",
                }}
              >
                Nebula profile
              </a>
            </div>

            {astrologerModeOpen ? (
              <div
                style={{
                  marginTop: 4,
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: "1px dashed #cbd6e2",
                  background: "#fff",
                  maxWidth: 560,
                }}
              >
                <div style={{ fontWeight: 900, color: "#1f2a44", marginBottom: 8 }}>
                  Astrologer Mode (PIN Protected)
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <input
                    type="password"
                    value={astrologerPin}
                    onChange={(e) => setAstrologerPin(e.target.value)}
                    placeholder="Enter PIN"
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd6e2",
                      outline: "none",
                      minWidth: 160,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setAvailability(true)}
                    style={{
                      padding: "10px 14px",
                      borderRadius: 999,
                      border: "1px solid #166534",
                      background: "#166534",
                      color: "#fff",
                      fontWeight: 900,
                      cursor: "pointer",
                    }}
                  >
                    Set Online
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvailability(false)}
                    style={{
                      padding: "10px 14px",
                      borderRadius: 999,
                      border: "1px solid #9a3412",
                      background: "#fff7ed",
                      color: "#9a3412",
                      fontWeight: 900,
                      cursor: "pointer",
                    }}
                  >
                    Set Offline
                  </button>
                </div>
                {astrologerModeError ? (
                  <div style={{ marginTop: 8, color: "#b91c1c", fontWeight: 700 }}>{astrologerModeError}</div>
                ) : null}
                {statusUpdatedAt ? (
                  <div style={{ marginTop: 8, color: "#4a6071", fontSize: 12 }}>
                    Last updated: {statusUpdatedAt}
                  </div>
                ) : null}
              </div>
            ) : null}

          </div>
        </HomeRow>

        <HomeRow
          id="astrobhai-fiverr-highlight"
          imgSrc="/images/Ganesha.jpeg"
          imgAlt="Fiverr client highlights"
          leftColWidth={320}
          imgStyle={{ objectFit: "contain", height: 230, maxHeight: 230, background: "#fff", padding: 10 }}
          leftContent={
            <div
              style={{
                marginBottom: 10,
                display: "inline-flex",
                alignItems: "center",
                padding: "6px 10px",
                borderRadius: 999,
                background: "#ecfdf3",
                border: "1px solid #bbf7d0",
                color: "#166534",
                fontWeight: 900,
                fontSize: 12,
              }}
            >
              Fiverr Verified Feedback
            </div>
          }
        >
          <h2 style={{ marginTop: 0, marginBottom: 8 }}>Fiverr client highlights</h2>
          <p style={{ marginTop: 0, color: "#4a6071", lineHeight: 1.65 }}>
            Before you read all testimonials, here is a quick snapshot of review quality, repeat-client trust, and buyer satisfaction from Fiverr clients.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a
              href={FIVERR_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "10px 14px",
                borderRadius: 999,
                background: "#111827",
                color: "#fff",
                textDecoration: "none",
                fontWeight: 900,
                border: "1px solid #111827",
              }}
            >
              Open Fiverr profile
            </a>
          </div>
        </HomeRow>

        <HomeRow
          id="astrobhai-details"
          imgSrc="/images/astrobhai.JPG"
          imgAlt="Astrobhai profile details and reviews"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ maxWidth: 980 }}>
            <h2 style={{ marginTop: 0 }}>Bio</h2>
            <div style={{ color: "#1f2a44", lineHeight: 1.75, maxWidth: 900 }}>
              <p style={{ marginTop: 0 }}>
                My name is Himanshu, and I work with astrology as a way to help you understand yourself and the direction your life is taking. When questions about relationships, work, business, or finances start to feel overwhelming, gaining a clearer view of your patterns can bring a sense of steadiness and confidence.
              </p>
              <p>
                Over the years, I have explored thousands of birth charts and combined astrology with tarot and numerology to look at timing, tendencies, and personal strengths. I approach each reading with the intention of making insight practical, so what we uncover feels relevant to your real-life choices rather than abstract ideas.
              </p>
              <p>
                I see astrology as a language that helps you recognize how your inner nature interacts with your circumstances. During a reading, we focus on awareness and understanding, so you can make decisions that feel thoughtful, aligned, and true to you.
              </p>
              <p style={{ marginBottom: 0 }}>
                This work is meant to support clarity and self-trust. When you feel ready to look at your situation with a wider perspective and move forward with more confidence, you are welcome to explore a reading with me.
              </p>
            </div>

            <div style={{ marginTop: 18, padding: "12px 14px", borderRadius: 12, border: "1px solid #cbd6e2", background: "#fff" }}>
              <div style={{ fontWeight: 950, color: "#1f2a44" }}>&ldquo;I am here to help you.&rdquo;</div>
              <div style={{ marginTop: 6, color: "#4a6071" }}>Astrobhai — now Himanshu Tiwari</div>
            </div>

            <div
              style={{
                marginTop: 18,
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 12,
              }}
            >
              <div style={{ border: "1px solid #cbd6e2", borderRadius: 12, padding: "14px 14px", background: "#fff" }}>
                <div style={{ fontSize: 34, fontWeight: 950, color: "#1f2a44" }}>9208</div>
                <div style={{ color: "#4a6071", fontWeight: 800 }}>consultations done</div>
              </div>
              <div style={{ border: "1px solid #cbd6e2", borderRadius: 12, padding: "14px 14px", background: "#fff" }}>
                <div style={{ fontSize: 34, fontWeight: 950, color: "#1f2a44" }}>15</div>
                <div style={{ color: "#4a6071", fontWeight: 800 }}>years of experience</div>
              </div>
              <div style={{ border: "1px solid #cbd6e2", borderRadius: 12, padding: "14px 14px", background: "#fff" }}>
                <div style={{ fontSize: 34, fontWeight: 950, color: "#1f2a44" }}>4.9</div>
                  <div style={{ color: "#4a6071", fontWeight: 800 }}>
                    Based on{" "}
                    <a
                      href={NEBULA_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 900 }}
                    >
                      324 reviews
                    </a>
                  </div>
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <h2 style={{ margin: 0 }}>Expertise</h2>
              <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 10 }}>
                {["Numerology", "Psychic", "Occult readings", "Spirituality"].map((item) => (
                  <span
                    key={item}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      padding: "8px 12px",
                      borderRadius: 999,
                      background: "#fff",
                      border: "1px solid #cbd6e2",
                      color: "#1f2a44",
                      fontWeight: 900,
                      fontSize: 14,
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>
              <div style={{ marginTop: 12, color: "#4a6071" }}>
                Want to start now? Scroll down to <a href="#start-chat" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>Ask your question</a>.
              </div>
            </div>

            <div style={{ marginTop: 22 }}>
              <div style={{ marginTop: 22, color: "#4a6071", fontSize: 14, lineHeight: 1.6 }}>
                <div style={{ fontWeight: 900, color: "#1f2a44", marginBottom: 6 }}>Quick note for Nebula clients</div>
                <p style={{ margin: 0 }}>
                  Search terms you can use to find this page: <strong>Astrobhai</strong>, <strong>Nebula psychic Astrobhai</strong>, <strong>Himanshu Tiwari Astrobhai</strong>.
                </p>
                <p style={{ margin: "10px 0 0 0" }}>
                  Back to <Link href="https://aheadterra.com/" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>Home</Link>.
                </p>
              </div>
            </div>
          </div>
        </HomeRow>

        <HomeRow
          id="astrobhai-fiverr-reviews"
          imgSrc="/images/Ganesha1.JPG"
          imgAlt="Fiverr review highlights"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ maxWidth: 980 }}>
              <h2 style={{ margin: 0 }}>What my Fiverr clients say</h2>
              <div style={{ marginTop: 10, color: "#4a6071", lineHeight: 1.65 }}>
                Fiverr reviews are shown first.
              </div>
              <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                <div style={{ display: "inline-flex", alignItems: "baseline", gap: 10 }}>
                  <div style={{ fontSize: 30, fontWeight: 950, color: "#1f2a44" }}>286</div>
                  <div style={{ color: "#4a6071", fontWeight: 900 }}>
                    total reviews on{" "}
                    <a
                      href={FIVERR_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 900 }}
                    >
                      Fiverr
                    </a>
                  </div>
                </div>
                <a
                  href={FIVERR_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "10px 14px",
                    borderRadius: 999,
                    background: "#fff",
                    color: "#0d47a1",
                    textDecoration: "none",
                    fontWeight: 900,
                    border: "1px solid #cbd6e2",
                  }}
                >
                  Read on Fiverr
                </a>
              </div>

              <div style={{ marginTop: 12, color: "#4a6071", lineHeight: 1.65 }}>
                Recent ratings (names anonymized):
              </div>

              <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                {(Array.isArray(FIVERR_REVIEW_SAMPLES) ? FIVERR_REVIEW_SAMPLES : []).slice(0, 20).map((r, idx) => (
                  <div
                    key={`${r?.name || "r"}-${r?.date || ""}-${idx}`}
                    style={{ border: "1px solid #cbd6e2", borderRadius: 12, padding: "12px 12px", background: "#fff" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                      <div style={{ fontWeight: 950, color: "#1f2a44" }}>{String(r?.name || "") || "Anonymous"}</div>
                      <div style={{ display: "grid", justifyItems: "end", lineHeight: 1.1 }}>
                        <span
                          aria-label={formatStars(r?.rating).label}
                          title={formatStars(r?.rating).label}
                          style={{ fontWeight: 950, color: "#1f2a44" }}
                        >
                          {formatStars(r?.rating).text}
                        </span>
                        <span style={{ fontSize: 12, color: "#4a6071", fontWeight: 800 }}>{formatRating(r?.rating)}</span>
                      </div>
                    </div>
                    <div style={{ marginTop: 6, color: "#4a6071", fontWeight: 800 }}>
                      {r?.country ? `${r.country}${r.repeatClient ? " • Repeat client" : ""}` : r?.repeatClient ? "Repeat client" : ""}
                    </div>
                    <div style={{ marginTop: 6, color: "#4a6071", fontWeight: 800 }}>{r?.date || ""}</div>
                    {r?.gig ? <div style={{ marginTop: 6, color: "#4a6071" }}>gig: {r.gig}</div> : null}
                    {r?.text ? (
                      <div style={{ marginTop: 10, color: "#1f2a44", whiteSpace: "pre-wrap", lineHeight: 1.65 }}>
                        {r.text}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
          </div>
        </HomeRow>

        <HomeRow
          id="astrobhai-nebula-reviews"
          imgSrc="/images/astrobhai.JPG"
          imgAlt="Nebula review highlights"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ maxWidth: 980 }}>
              <h2 style={{ margin: 0 }}>What my Nebula clients say</h2>
              <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                <div style={{ display: "inline-flex", alignItems: "baseline", gap: 10 }}>
                  <div style={{ fontSize: 30, fontWeight: 950, color: "#1f2a44" }}>4.9</div>
                  <div style={{ color: "#4a6071", fontWeight: 900 }}>
                    Based on{" "}
                    <a
                      href={NEBULA_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 900 }}
                    >
                      324 reviews
                    </a>
                  </div>
                </div>
                <a
                  href={NEBULA_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "10px 14px",
                    borderRadius: 999,
                    background: "#fff",
                    color: "#0d47a1",
                    textDecoration: "none",
                    fontWeight: 900,
                    border: "1px solid #cbd6e2",
                  }}
                >
                  Read on Nebula
                </a>
              </div>

              <div style={{ marginTop: 12, color: "#4a6071", lineHeight: 1.65 }}>
                Recent ratings (names anonymized):
              </div>

              <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                {(Array.isArray(NEBULA_REVIEW_SAMPLES) ? NEBULA_REVIEW_SAMPLES : []).slice(0, 20).map((r, idx) => (
                  <div
                    key={`${r?.name || "r"}-${r?.date || ""}-${idx}`}
                    style={{ border: "1px solid #cbd6e2", borderRadius: 12, padding: "12px 12px", background: "#fff" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                      <div style={{ fontWeight: 950, color: "#1f2a44" }}>{anonymizeReviewerName(r?.name)}</div>
                      <div style={{ display: "grid", justifyItems: "end", lineHeight: 1.1 }}>
                        <span
                          aria-label={formatStars(r?.rating).label}
                          title={formatStars(r?.rating).label}
                          style={{ fontWeight: 950, color: "#1f2a44" }}
                        >
                          {formatStars(r?.rating).text}
                        </span>
                        <span style={{ fontSize: 12, color: "#4a6071", fontWeight: 800 }}>{formatRating(r?.rating)}</span>
                      </div>
                    </div>
                    <div style={{ marginTop: 6, color: "#4a6071", fontWeight: 800 }}>{r?.date || ""}</div>
                  </div>
                ))}
              </div>
          </div>
        </HomeRow>

        <HomeRow
          id="astrobhai-shared-reviews"
          imgSrc="/images/Ganesha.jpeg"
          imgAlt="Shared client testimonials"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ maxWidth: 980 }}>
              <h2 style={{ margin: 0 }}>Reviews</h2>
              <div style={{ marginTop: 10, color: "#4a6071", lineHeight: 1.65 }}>
                Reviews shown here are ones shared with permission.
              </div>

              {Array.isArray(REVIEWS) && REVIEWS.length > 0 ? (
                <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
                  {REVIEWS.slice(0, 12).map((review, idx) => (
                    <div
                      key={`${review?.name || "review"}-${idx}`}
                      style={{
                        border: "1px solid #cbd6e2",
                        borderRadius: 12,
                        padding: "14px 14px",
                        background: "#fff",
                      }}
                    >
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "baseline" }}>
                        <div style={{ fontWeight: 950, color: "#1f2a44" }}>{review?.name || "Anonymous"}</div>
                        {review?.rating ? (
                          <div style={{ display: "inline-flex", gap: 10, alignItems: "baseline" }}>
                            <span
                              aria-label={formatStars(review.rating).label}
                              title={formatStars(review.rating).label}
                              style={{ fontWeight: 950, color: "#1f2a44" }}
                            >
                              {formatStars(review.rating).text}
                            </span>
                            <span style={{ color: "#4a6071", fontWeight: 900 }}>{formatRating(review.rating)} / 5</span>
                          </div>
                        ) : null}
                      </div>
                      {review?.text ? (
                        <div style={{ marginTop: 8, color: "#1f2a44", whiteSpace: "pre-wrap", lineHeight: 1.65 }}>
                          {review.text}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 12 }}>
                  <a
                    href={NEBULA_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "10px 14px",
                      borderRadius: 999,
                      background: "#fff",
                      color: "#0d47a1",
                      textDecoration: "none",
                      fontWeight: 900,
                      border: "1px solid #cbd6e2",
                    }}
                  >
                    See reviews on Nebula
                  </a>
                  <a
                    href={FIVERR_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "10px 14px",
                      borderRadius: 999,
                      background: "#fff",
                      color: "#0d47a1",
                      textDecoration: "none",
                      fontWeight: 900,
                      border: "1px solid #cbd6e2",
                    }}
                  >
                    See reviews on Fiverr
                  </a>
                </div>
              )}
          </div>
        </HomeRow>
      </div>
    </main>
    </>
  );
}
