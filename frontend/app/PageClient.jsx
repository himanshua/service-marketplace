"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { track } from "@vercel/analytics/react";
import "./profile/profile.css";
import "./globals.css";
import UniversalShareBar from "./components/UniversalShareBar";
import { shareItems } from "./share/data";
import FAQAccordion from "./components/FAQAccordion";
import { clearBrowserAheadTerraJwt } from "../lib/cmsEndpoints";
import Testimonial from "./components/Testimonial";
import { HomeRow } from "./components/HomeRow";
import { FaWhatsapp, FaPaypal, FaPhoneAlt, FaSms } from "react-icons/fa";

const shareChoices = Object.keys(shareItems);

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://service-marketplace-backend.onrender.com";

const DEFAULT_WHATSAPP_URL = "https://wa.me/919336254564";
const ENV_WHATSAPP_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
const WHATSAPP_URL = ENV_WHATSAPP_URL.includes("9336254564")
  ? ENV_WHATSAPP_URL
  : DEFAULT_WHATSAPP_URL;

const WHATSAPP_CALL_URL =
  process.env.NEXT_PUBLIC_WHATSAPP_CALL_URL ||
  "whatsapp://send?phone=919336254564&text=Hi%20Himanshu%2C%20please%20call%20me%20for%20a%20reading.";

const SMS_URL =
  process.env.NEXT_PUBLIC_SMS_URL ||
  "sms:+919336254564?body=Hi%20Himanshu%2C%20I%20want%20a%20reading.";

const CALL_URL =
  process.env.NEXT_PUBLIC_CALL_URL || "tel:+919336254564";

const CARD_CHECKOUT_URL = "https://aheadterra.com/pay/checkout";

const PAYPAL_URL =
  process.env.NEXT_PUBLIC_PAYPAL_URL ||
  "https://www.paypal.com/paypalme/aheadterra";

const REMINDER_INITIAL_DELAY = 6000;
const REMINDER_SNOOZE_DELAY = 60000;
const REMINDER_CHIME_PATTERNS = [
  [
    { freq: 396, start: 0.0, duration: 0.26, gain: 0.16, type: "sine" },
    { freq: 528, start: 0.16, duration: 0.34, gain: 0.13, type: "triangle" },
    { freq: 639, start: 0.34, duration: 0.42, gain: 0.11, type: "sine" },
  ],
  [
    { freq: 417, start: 0.0, duration: 0.22, gain: 0.16, type: "triangle" },
    { freq: 528, start: 0.12, duration: 0.3, gain: 0.13, type: "sine" },
    { freq: 741, start: 0.3, duration: 0.42, gain: 0.11, type: "triangle" },
  ],
  [
    { freq: 432, start: 0.0, duration: 0.24, gain: 0.15, type: "sine" },
    { freq: 594, start: 0.14, duration: 0.28, gain: 0.13, type: "triangle" },
    { freq: 704, start: 0.31, duration: 0.44, gain: 0.1, type: "sine" },
  ],
];

export default function PageClient(props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [showSignupReminder, setShowSignupReminder] = useState(false);
  const [signupReminderSeconds, setSignupReminderSeconds] = useState(60);
  const [activeShareKey, setActiveShareKey] = useState(shareChoices[0] || "");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackNotice, setFeedbackNotice] = useState("");
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackHoneypot, setFeedbackHoneypot] = useState("");
  const [feedbackEmail, setFeedbackEmail] = useState("");
  const [feedbackCode, setFeedbackCode] = useState("");
  const [feedbackStage, setFeedbackStage] = useState("compose");
  const heroShareKey = shareChoices[0] || "";
  const reminderAudioRef = useRef(null);
  const reminderAudioCtxRef = useRef(null);
  const reminderTimerRef = useRef(null);
  const reminderAudioUnlockedRef = useRef(false);
  const reminderShownRef = useRef(false);
  const reminderSnoozeUntilRef = useRef(0);
  const pendingChimeRef = useRef(false);
  const chimePatternIndexRef = useRef(0);
  const isLoggedInRef = useRef(false);

  const playFallbackReminderAudio = useCallback(() => {
    if (!reminderAudioRef.current) {
      pendingChimeRef.current = true;
      return;
    }
    pendingChimeRef.current = false;
    reminderAudioRef.current.currentTime = 0;
    reminderAudioRef.current.play().catch(() => {
      pendingChimeRef.current = true;
    });
  }, []);

  const loggedInUser = user || (session && session.user); // <-- move up before effects

  const playReminderChime = useCallback(() => {
    if (!reminderAudioUnlockedRef.current) {
      pendingChimeRef.current = true;
      return;
    }

    const ctx = reminderAudioCtxRef.current;
    if (ctx) {
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      if (ctx.state !== "running") {
        playFallbackReminderAudio();
        return;
      }

      try {
        const patternIndex = chimePatternIndexRef.current % REMINDER_CHIME_PATTERNS.length;
        const notes = REMINDER_CHIME_PATTERNS[patternIndex];
        chimePatternIndexRef.current += 1;
        const now = ctx.currentTime;

        notes.forEach((note) => {
          const osc = ctx.createOscillator();
          const gainNode = ctx.createGain();
          osc.type = note.type;
          osc.frequency.value = note.freq;

          gainNode.gain.setValueAtTime(0.0001, now + note.start);
          gainNode.gain.exponentialRampToValueAtTime(note.gain, now + note.start + 0.03);
          gainNode.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);

          osc.connect(gainNode);
          gainNode.connect(ctx.destination);
          osc.start(now + note.start);
          osc.stop(now + note.start + note.duration + 0.03);
        });

        pendingChimeRef.current = false;
        return;
      } catch {
        playFallbackReminderAudio();
        return;
      }

    }

    playFallbackReminderAudio();
  }, [playFallbackReminderAudio]);

  const unlockAudio = useCallback(async () => {
    if (reminderAudioUnlockedRef.current) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !reminderAudioCtxRef.current) {
        reminderAudioCtxRef.current = new AudioCtx();
      }

      if (reminderAudioCtxRef.current && reminderAudioCtxRef.current.state !== "running") {
        await reminderAudioCtxRef.current.resume();
      }

      reminderAudioUnlockedRef.current = true;
      if (pendingChimeRef.current) playReminderChime();
    } catch {
      if (!reminderAudioRef.current) return;
      try {
        await reminderAudioRef.current.play();
        reminderAudioRef.current.pause();
        reminderAudioRef.current.currentTime = 0;
        reminderAudioUnlockedRef.current = true;
        if (pendingChimeRef.current) playReminderChime();
      } catch {}
    }
  }, [playReminderChime]);

  const showReminder = useCallback(() => {
    if (isLoggedInRef.current) return;
    if (reminderShownRef.current) return;
    if (Date.now() < reminderSnoozeUntilRef.current) return;

    reminderShownRef.current = true;
    setSignupReminderSeconds(60);
    setShowSignupReminder(true);
    playReminderChime();
  }, [playReminderChime]);

  const scheduleReminder = useCallback(
    (delay = REMINDER_INITIAL_DELAY) => {
      if (isLoggedInRef.current) return;
      if (reminderTimerRef.current) clearTimeout(reminderTimerRef.current);
      reminderTimerRef.current = setTimeout(showReminder, delay);
    },
    [showReminder]
  );

  const handleDismissReminder = useCallback(() => {
    setShowSignupReminder(false);
    setSignupReminderSeconds(60);
    reminderShownRef.current = false;
    reminderSnoozeUntilRef.current = Date.now() + REMINDER_SNOOZE_DELAY;
    scheduleReminder(REMINDER_SNOOZE_DELAY);
  }, [scheduleReminder]);

  const handleShowReminderNow = useCallback(() => {
    if (loggedInUser) return;
    reminderSnoozeUntilRef.current = 0;
    reminderShownRef.current = false;
    showReminder();
  }, [loggedInUser, showReminder]);

  useEffect(() => {
    const audio = new Audio("/sounds/reminder-chime.mp3");
    audio.preload = "auto";
    reminderAudioRef.current = audio;
    return () => {
      audio.pause();
      reminderAudioRef.current = null;
      if (reminderAudioCtxRef.current) {
        reminderAudioCtxRef.current.close().catch(() => {});
        reminderAudioCtxRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (loading || loggedInUser) return;
    const handlePointerDown = async () => {
      await unlockAudio();
      showReminder();
    };
    window.addEventListener("pointerdown", handlePointerDown);
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, [loading, loggedInUser, unlockAudio, showReminder]);

  useEffect(() => {
    if (loading || loggedInUser) return;
    scheduleReminder(REMINDER_INITIAL_DELAY);
    return () => {
      if (reminderTimerRef.current) {
        clearTimeout(reminderTimerRef.current);
        reminderTimerRef.current = null;
      }
    };
  }, [loading, loggedInUser, scheduleReminder]);

  useEffect(() => {
    if (!showSignupReminder || !!loggedInUser) return undefined;
    const timer = window.setInterval(() => {
      setSignupReminderSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [showSignupReminder, loggedInUser]);

  useEffect(() => {
    if (!showSignupReminder || signupReminderSeconds !== 0) return;
    handleDismissReminder();
  }, [showSignupReminder, signupReminderSeconds, handleDismissReminder]);

  useEffect(() => {
    isLoggedInRef.current = !!loggedInUser;
    if (loggedInUser && reminderTimerRef.current) {
      clearTimeout(reminderTimerRef.current);
      reminderTimerRef.current = null;
    }
    if (loggedInUser) {
      setShowSignupReminder(false);
      reminderShownRef.current = false;
      reminderSnoozeUntilRef.current = 0;
    }
  }, [loggedInUser]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }
    fetch(`${API}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    fetch(`${API}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.user) setUser(data.user);
        else {
          localStorage.removeItem("token");
          localStorage.removeItem("role");
          localStorage.removeItem("user");
          clearBrowserAheadTerraJwt(window);
          window.dispatchEvent(new Event("aheadterra:auth-changed"));
        }
      })
      .catch((err) => {
        console.error("Auth check failed:", err);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (session && session.user && !localStorage.getItem("token")) {
      fetch(`${API}/api/auth/google-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: session.user.email,
          name: session.user.name,
          image: session.user.image,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.token) {
            localStorage.setItem("token", data.token);
            window.location.href = "https://aheadterra.com/how-to-order";
          }
        });
    }
  }, [session, searchParams]);

  useEffect(() => {
    const scrollToHash = () => {
      const hash = window.location.hash;
      if (hash) {
        const id = hash.substring(1);
        const delays = [100, 300, 600, 900, 1500, 2500]; // Add longer delays
        delays.forEach((delay) => {
          setTimeout(() => {
            const element = document.getElementById(id);
            if (element) {
              element.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }, delay);
        });
      }
    };

    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);
    return () => window.removeEventListener("hashchange", scrollToHash);
  }, []);

  useEffect(() => track("cta_view_home"), []);

  const handlePrimaryCta = () => {
    track("cta_click_home");
    if (!loggedInUser) {
      setShowAuthPrompt(true);
      return;
    }
    router.push("/services");
  };

  const handleAuth = (provider) => {
    track("auth_start", { provider });
    if (provider === "google") {
      signIn("google", { callbackUrl: "https://aheadterra.com/how-to-order" });
    } else if (provider === "login") {
      router.push("/login?redirect=services");
    } else {
      router.push("/signup");
    }
  };

  const handleFeedbackSend = useCallback(async () => {
    const message = feedbackMessage.trim();
    const email = feedbackEmail.trim();
    if (!email) {
      setFeedbackError("Please add your email so I can confirm you.");
      return;
    }
    const emailRegex = /[^@]+@[^@]+\.[^@]+/;
    if (!emailRegex.test(email)) {
      setFeedbackError("That email address looks off. Please double-check it.");
      return;
    }
    if (!message) {
      setFeedbackError("Please write a comment before sending.");
      return;
    }
    if (message.length < 10) {
      setFeedbackError("Please add a little more detail (10+ characters).");
      return;
    }
    setFeedbackError("");
    setFeedbackNotice("");
    setFeedbackSubmitting(true);
    try {
      const response = await fetch(`${API}/api/feedback/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, email, honeypot: feedbackHoneypot }),
      });
      if (response.status === 204) {
        setFeedbackNotice("Thanks! (Filtered as bot attempt.)");
        setFeedbackSubmitting(false);
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFeedbackError(data?.message || "Unable to send the verification email right now.");
        setFeedbackSubmitting(false);
        return;
      }
      setFeedbackNotice(data?.message || "Verification code sent. Check your inbox within the next few minutes.");
      setFeedbackStage("verify");
      setFeedbackCode("");
    } catch (error) {
      console.error("Feedback send failed", error);
      setFeedbackError("Network issue prevented sending your note. Please try again.");
    } finally {
      setFeedbackSubmitting(false);
    }
  }, [API, feedbackEmail, feedbackHoneypot, feedbackMessage]);

  const handleFeedbackVerify = useCallback(async () => {
    const email = feedbackEmail.trim();
    const code = feedbackCode.trim();
    if (!email) {
      setFeedbackError("Please enter the same email you used before.");
      return;
    }
    if (!/^[0-9]{6}$/.test(code)) {
      setFeedbackError("Enter the 6-digit code from your email.");
      return;
    }
    setFeedbackError("");
    setFeedbackNotice("");
    setFeedbackSubmitting(true);
    try {
      const response = await fetch(`${API}/api/feedback/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFeedbackError(data?.message || "Unable to verify that code. Please try again.");
        setFeedbackSubmitting(false);
        return;
      }
      setFeedbackNotice(data?.message || "Feedback delivered. Thank you!");
      setFeedbackMessage("");
      setFeedbackCode("");
      setFeedbackStage("compose");
      setFeedbackHoneypot("");
    } catch (error) {
      console.error("Feedback verification failed", error);
      setFeedbackError("Network issue prevented verifying your code. Please try again.");
    } finally {
      setFeedbackSubmitting(false);
    }
  }, [API, feedbackCode, feedbackEmail]);

  const handleFeedbackClear = useCallback(() => {
    setFeedbackMessage("");
    setFeedbackEmail("");
    setFeedbackCode("");
    setFeedbackStage("compose");
    setFeedbackError("");
    setFeedbackNotice("");
    setFeedbackHoneypot("");
  }, []);

  if (loading || status === "loading") {
    return <main className="profile-main">Loading…</main>;
  }

  return (
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow imgSrc="/images/Ganesha1.JPG" imgAlt="Welcome" id="welcome-section">
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
            <div style={{ textAlign: "right" }}>
              <p style={{ margin: "0 0 6px 0", fontSize: 16, color: "#1f2a44" }}>
                Share Terra with someone who’d love Jyotishavidya or Psychic insights:
              </p>
              <UniversalShareBar
                shareChoices={shareChoices}
                shareImages={shareItems}
                shareBaseUrl="https://aheadterra.com/share"
              />
              <p style={{ margin: "8px 0 0 0", fontSize: 14, color: "#374045" }}>
                Contact: <a href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2" }}>Email Himanshu</a>
              </p>

<div
  style={{
    marginTop: 10,
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 8,
    width: "min(100%, 760px)",
    padding: 10,
    borderRadius: 12,
    border: "1px solid #d6e4f0",
    background: "linear-gradient(180deg,#ffffff,#f7fbff)",
  }}
>
  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", background: "#25D366", color: "#fff", fontWeight: 800, textAlign: "center", padding: "10px 12px", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
    <FaWhatsapp size={18} /> Chat Now for Reading/Immediate Answers
  </a>

  <a href={WHATSAPP_CALL_URL} style={{ textDecoration: "none", background: "#128C7E", color: "#fff", fontWeight: 800, textAlign: "center", padding: "10px 12px", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
    <FaWhatsapp size={18} /> <FaPhoneAlt size={14} /> WhatsApp Call for Reading
  </a>

  <a href={SMS_URL} style={{ textDecoration: "none", background: "#455a64", color: "#fff", fontWeight: 800, textAlign: "center", padding: "10px 12px", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
    <FaSms size={16} /> SMS for Reading/Quick Reply
  </a>

  <a href={CALL_URL} style={{ textDecoration: "none", background: "#1565c0", color: "#fff", fontWeight: 800, textAlign: "center", padding: "10px 12px", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
    <FaPhoneAlt size={15} /> Direct Call for Reading
  </a>

  <a href={CARD_CHECKOUT_URL} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", background: "#0d47a1", color: "#fff", fontWeight: 800, textAlign: "center", padding: "10px 12px", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
    Secure Your Reading/Chat (Card Checkout)
  </a>

  <a href={PAYPAL_URL} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", background: "#fff", color: "#0d47a1", fontWeight: 800, textAlign: "center", padding: "10px 12px", borderRadius: 10, border: "1px solid #b9cde4", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
    <FaPaypal size={18} /> Secure Your Reading/Chat ($11 PayPal)
  </a>
</div>
            </div>
          </div>
          <h2>Beej Mantra</h2>
          <p style={{ color: "#111827" }}>
            Aum Hreem Hraum Suryayeh Namah, Aum Hreem Shreem Chandraya Namah, Aum Eim Hreem Shreem Mangalayeh Namah, Aum Aim Streem Bam Budhayeh Namah, Aum Hreem Brahm Brihaspatayeh Namah, Aum Hreem Shreem Shukrayeh Namah, Aum Hreem Shreem Sam Sanneshcharayeh Namah, Aum Eim Hreem Rahuvey Namah, Aum Eim Hreem Ketuvey Namah.
          </p>
        </HomeRow>

        <HomeRow imgSrc="/images/astrobhai.JPG" imgAlt="Astrobhai is now Himanshu Tiwari" id="astrobhai-section">
          <h2 style={{ marginTop: 0 }}>Astrobhai is now Himanshu Tiwari</h2>
          <p style={{ color: "#1f2a44", lineHeight: 1.7 }}>
            If you chatted with <strong>Astrobhai</strong> on Nebula, you can now connect with me directly on AheadTerra.
            Use this page if you searched: <strong>Astrobhai Nebula psychic</strong>.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 10 }}>
            <Link
              href="/astrobhai"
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
              Start chat with Astrobhai
            </Link>
            <a
              href="https://www.fiverr.com/himanshutiwari"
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
          </div>
          <p style={{ marginTop: 10, fontSize: 14, color: "#4a6071", lineHeight: 1.6 }}>
            Note: AheadTerra is independent and not affiliated with or endorsed by Nebula.
          </p>
        </HomeRow>

      

<HomeRow
  imgSrc="/images/Destiny.jpg"
  imgAlt="ज्योतिषशास्त्र"
  id="destiny-section"
  leftContent={
    <>
      <h1>ज्योतिषशास्त्र</h1>
      <p>
        भविष्यवाणी<br />
        कुंडली<br />
      </p>
    </>
  }
>
  <p>
    Terra is a school<br />
    All planets are schools<br />
    <a
      href="https://astromnc.blogspot.com/2026/01/all-2026-annual-horoscope-astromnc.html"
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: "#1976d2", textDecoration: "underline" }}
    >
    2026 Horoscope Predictions: Annual Rashifal for All 12 Zodiac Signs
    </a>
  </p>
  <div style={{ marginTop: 24 }}>
    <strong>Q. Are you accepting reading requests?</strong>
    <br />
    <span>
  <strong>A.</strong> The 2026 Jyotishavidya readings calendar is now open for the months of April and May 2026.<br /><br />
  Limited slots for June and July 2026 are also expected to be available soon.<br /><br />
  Please feel welcome to <a
    href="https://aheadterra.com/how-to-order"
    rel="noopener noreferrer"
    style={{ color: "#1976d2", textDecoration: "underline" }}
  >order a Jyotishavidya reading</a> at your convenience.
</span>
  </div>

  <div style={{ marginTop: 32, borderTop: "1px solid #d3d3d3", paddingTop: 24 }}>
    <h3 style={{ marginBottom: 12 }}>Q. Will you continue to update the website / web app?</h3>
    <p style={{ color: "#1f2a44", lineHeight: 1.6 }}>
      <strong>A.</strong> Yes. AheadTerra functions as both a living knowledge base and an interactive application. It is meant to be read, studied, and actively used.
    </p>
    <div
      style={{
        margin: "12px 0 18px",
        padding: "18px 20px",
        borderRadius: 12,
        border: "1px solid #cbd6e2",
        background: "linear-gradient(135deg, rgba(224,242,255,0.65) 0%, rgba(235,248,255,0.4) 100%)",
      }}
    >
      <p style={{ margin: 0, color: "#0d47a1", fontWeight: 600 }}>
        Continuous roadmap: research ↔ design ↔ engineering
      </p>
      <p style={{ margin: "8px 0 0", color: "#1f2a44", lineHeight: 1.55 }}>
        Notes, sketches, and interface mockups sit side by side here, so new visuals, calculators, and share cards can launch together whenever a milestone is ready.
      </p>
    </div>
    <p style={{ color: "#1f2a44", lineHeight: 1.6 }}>
      I research, write, and build everything you see here. My focus on AheadTerra is psychic, tarot, and Jyotish (Vedic astrology) guidance — with practical tools that help you apply the insight in daily life.
    </p>
    <ol style={{ margin: "12px 0", paddingLeft: 22, color: "#1f2a44", lineHeight: 1.6 }}>
      <li>
        <strong>
          <a href="#12-houses-section" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            Bhavas (12 Houses)
          </a>:
        </strong> In progress — clear case studies, historical examples, and practical keywords for each house, updated as research deepens.
      </li>
      <li>
        <strong>Rashis (12 Zodiac Signs):</strong> In progress — concise lifestyle templates, vocational cues, and compatibility notes for all signs.
      </li>
      <li>
        <strong>
          <a href="#nine-planets-section" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            Grahas (9 Planetary Teachers)
          </a>:
        </strong> In progress — teachings on planetary archetypes, remedies, and how they mentor the chart owner.
      </li>
      <li>
        <strong>
          <a href="#nakshatra-section" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            Nakshatras (27 Lunar Mansions)
          </a>:
        </strong> In progress — symbolism, presiding deities, and modern interpretations gathered from classical sources.
      </li>
      <li>
        <strong>
          <a href="/gochara-transit-main-page" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            Applied Topics (Gochara Transit)
          </a>
          :
        </strong> In progress — transits, dashas, yogas, tarot spreads, numerology methods, and how they interface with everyday decisions.
      </li>
    </ol>
      <ol style={{ margin: "18px 0", paddingLeft: 22, color: "#1f2a44", lineHeight: 1.6 }}>
      <li>
        <strong>
          <Link href="/tarot" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            🔮 Pick a Card Tarot
          </Link>
        </strong>
        {" "}
        — Grab this for a rapid digital draw, then expand into a full spread whenever you need extra insight.
      </li>
      <li>
        <strong>
          <Link href="/planetpulse" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            ⚡ Your 2026 Focus
          </Link>
        </strong>
        {" "}
        — Reveal a single practical focus for the year and one clear action to take now.
      </li>
      <li>
        <strong>
          <Link href="/baby-name" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            👶 Baby Name Numerology
          </Link>
        </strong>
        {" "}
        — In progress beta; explore this option to weigh new names for vibration, strengths, and supportive qualities.
      </li>
      <li>
        <strong>
          <Link href="/brand-check" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            🏢 Business / Brand Name Check
          </Link>
        </strong>
        {" "}
        — In progress beta; use this to test how a brand identity lines up with growth, trust, and memorability.
      </li>
      <li>
        <strong>
          <Link href="/username-numerology" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            ✨ Username Numerology
          </Link>
        </strong>
        {" "}
        — In progress beta; tap this tool to paste any handle or social ID and read its energetic signal.
      </li>
      <li>
        <strong>
          <Link href="/numerology/calculator" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            🔢 Quick Numerology Calculator
          </Link>
        </strong>
        {" "}
        — In progress beta; choose this when you want life path, destiny, and soul urge numbers explained in seconds.
      </li>
      <li>
        <strong>
          <Link href="/personal-day" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            📬 Personal Day Message (Email)
          </Link>
        </strong>
        {" "}
        — In progress beta; opt in here to receive a concise daily email framing each day’s opportunity and tone.
      </li>
      <li>
        <strong>
          <Link href="/angel-numbers" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            🕊️ Angel Numbers Explained
          </Link>
        </strong>
        {" "}
        — In progress beta; open this guide to decode repeating numbers like 111, 222, or 404 with concise interpretations.
      </li>
      <li>
        <strong>
          <Link href="/tarot" style={{ color: "#0d47a1", textDecoration: "underline" }}>
            🧭 Tarot for Decision-Making
          </Link>
        </strong>
        {" "}
        — In progress beta; select this to access structured spreads for career, business, or relationships when the stakes feel high.
      </li>
      <li>
        <strong>
          <a
            href="https://astro.aheadterra.com/how-to-order"
            style={{ color: "#0d47a1", textDecoration: "underline" }}
          >
            📝 Guided Reading Requests
          </a>
        </strong>
        {" "}
        — In progress beta; start here to follow step-by-step ordering with timelines, sample questions, and contact details.
      </li>
    </ol>
    <p style={{ color: "#1f2a44", lineHeight: 1.6 }}>
      Standards notice: All content initiatives and app experiments remain works in progress and are subject to AheadTerra terms of service and privacy policy updates scheduled for 2026 publication. Review the latest status on our
      {" "}
      <a href="/standards" style={{ color: "#0d47a1", fontWeight: 600 }}>Standards & Privacy</a>
      {" "}
      hub, along with the dedicated
      {" "}
      <a href="/terms" style={{ color: "#0d47a1", fontWeight: 600 }}>Terms & Conditions</a>
      {" "}
      and
      {" "}
      <a href="/privacy" style={{ color: "#0d47a1", fontWeight: 600 }}>Privacy Policy</a>
      {" "}
      pages.
    </p>
    <p style={{ color: "#1f2a44", lineHeight: 1.6 }}>
      Expect steady improvements, as time permits, guided by user feedback, careful study, and real-world application. Ancient wisdom deserves modern craftsmanship.
      <br />— HAT
    </p>
    <p style={{ color: "#1f2a44", lineHeight: 1.6 }}>
      I welcome your thoughts. Please email your comments or suggestions at
      {" "}
      <a href="mailto:himanshu@aheadterra.com" style={{ color: "#0d47a1", fontWeight: 600 }}>himanshu@aheadterra.com</a>
      . Thank you to everyone who already shares encouraging notes—your appreciation keeps this work alive.
    </p>
    <div
      id="feedback-section"
      style={{
        marginTop: 12,
        padding: "12px 16px",
        background: "#f5f5f5",
        borderRadius: 10,
        border: "1px solid #d1d9de",
      }}
    >
      <label htmlFor="feedback-email" style={{ display: "block", fontWeight: 600, marginBottom: 6, color: "#1f2a44" }}>
        Prefer to jot it here instead? Verified notes go straight to Himanshu.
      </label>
      <input
        id="feedback-email"
        type="email"
        value={feedbackEmail}
        onChange={(event) => {
          const next = event.target.value;
          setFeedbackEmail(next);
          if (feedbackStage !== "compose") {
            setFeedbackStage("compose");
            setFeedbackCode("");
          }
          if (feedbackError) setFeedbackError("");
          if (feedbackNotice) setFeedbackNotice("");
        }}
        placeholder="you@example.com"
        style={{
          width: "100%",
          padding: "8px 10px",
          borderRadius: 6,
          border: "1px solid #b0bec5",
          fontFamily: "inherit",
          fontSize: "0.95rem",
          color: "#1f2a44",
          marginBottom: 10,
        }}
      />
      <textarea
        id="feedback-note"
        value={feedbackMessage}
        onChange={(event) => {
          const next = event.target.value;
          setFeedbackMessage(next);
          if (feedbackStage !== "compose") {
            setFeedbackStage("compose");
            setFeedbackCode("");
          }
          if (feedbackError) setFeedbackError("");
          if (feedbackNotice) setFeedbackNotice("");
        }}
        rows={4}
        placeholder="Write your comment or suggestion here..."
        style={{
          width: "100%",
          padding: "8px 10px",
          borderRadius: 6,
          border: "1px solid #b0bec5",
          resize: "vertical",
          fontFamily: "inherit",
          fontSize: "0.95rem",
          color: "#1f2a44",
        }}
      />
      {feedbackStage === "verify" && (
        <div style={{ marginTop: 12 }}>
          <p style={{ margin: "0 0 6px 0", fontSize: "0.9rem", color: "#1f2a44" }}>
            Enter the 6-digit code sent to {feedbackEmail || "your email"} to deliver this note.
          </p>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={feedbackCode}
            onChange={(event) => {
              setFeedbackCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6));
              if (feedbackError) setFeedbackError("");
              if (feedbackNotice) setFeedbackNotice("");
            }}
            placeholder="123456"
            style={{
              width: "140px",
              padding: "8px 10px",
              borderRadius: 6,
              border: "1px solid #b0bec5",
              fontFamily: "inherit",
              fontSize: "1rem",
              letterSpacing: "4px",
              textAlign: "center",
              color: "#1f2a44",
            }}
          />
        </div>
      )}
      {feedbackError && (
        <p style={{ color: "#c62828", margin: "8px 0 0 0", fontSize: "0.85rem" }}>{feedbackError}</p>
      )}
      {feedbackNotice && !feedbackError && (
        <p style={{ color: "#2e7d32", margin: "8px 0 0 0", fontSize: "0.85rem" }}>{feedbackNotice}</p>
      )}
      <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
        {feedbackStage === "compose" && (
          <>
            <button
              type="button"
              onClick={handleFeedbackSend}
              disabled={feedbackSubmitting}
              style={{
                background: feedbackSubmitting ? "#90a4ae" : "#0d47a1",
                color: "#fff",
                border: "none",
                padding: "8px 14px",
                borderRadius: 6,
                cursor: feedbackSubmitting ? "not-allowed" : "pointer",
                fontWeight: 600,
              }}
            >
              {feedbackSubmitting ? "Sending…" : "Send verification code"}
            </button>
            <button
              type="button"
              onClick={handleFeedbackClear}
              disabled={feedbackSubmitting && !feedbackMessage}
              style={{
                background: "#eceff1",
                color: "#1f2a44",
                border: "1px solid #cfd8dc",
                padding: "8px 14px",
                borderRadius: 6,
                cursor: feedbackSubmitting && !feedbackMessage ? "not-allowed" : "pointer",
              }}
            >
              Clear
            </button>
          </>
        )}
        {feedbackStage === "verify" && (
          <>
            <button
              type="button"
              onClick={handleFeedbackVerify}
              disabled={feedbackSubmitting}
              style={{
                background: feedbackSubmitting ? "#90a4ae" : "#0d47a1",
                color: "#fff",
                border: "none",
                padding: "8px 14px",
                borderRadius: 6,
                cursor: feedbackSubmitting ? "not-allowed" : "pointer",
                fontWeight: 600,
              }}
            >
              {feedbackSubmitting ? "Checking…" : "Confirm code"}
            </button>
            <button
              type="button"
              onClick={handleFeedbackSend}
              disabled={feedbackSubmitting}
              style={{
                background: "#eceff1",
                color: "#1f2a44",
                border: "1px solid #cfd8dc",
                padding: "8px 14px",
                borderRadius: 6,
                cursor: feedbackSubmitting ? "not-allowed" : "pointer",
              }}
            >
              Resend code
            </button>
            <button
              type="button"
              onClick={handleFeedbackClear}
              disabled={feedbackSubmitting}
              style={{
                background: "#eceff1",
                color: "#1f2a44",
                border: "1px solid #cfd8dc",
                padding: "8px 14px",
                borderRadius: 6,
                cursor: feedbackSubmitting ? "not-allowed" : "pointer",
              }}
            >
              Cancel
            </button>
          </>
        )}
      </div>
      <input
        type="text"
        value={feedbackHoneypot}
        onChange={(event) => setFeedbackHoneypot(event.target.value)}
        aria-hidden="true"
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}
      />
    </div>
    <p style={{ color: "#1f2a44", lineHeight: 1.6 }}>
      Wishing you and your family feel lasting happiness, find gentleness as you heal from sorrow, receive guidance from the inner light, succeed in every worthy endeavour, and stay devoted to learning the samayavidya.
      <br />— HAT
    </p>
  </div>
</HomeRow>

        {/* Top Reviews — real Fiverr highlights */}
        <HomeRow label={
    <>
      Voices of Gratitude <br />
      Testimonials / Client Experiences
    </>
  } imgSrc="/images/testimonials1.jpg" imgAlt="Reviews" id="top-reviews">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <div style={{ padding: 18, borderRadius: 10, background: "linear-gradient(180deg,#fff,#fbfbff)", boxShadow: "0 4px 18px rgba(0,0,0,0.06)", border: "1px solid #e6e9ef" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>siavashsefidvas <span style={{ fontWeight: 600, fontSize: 12, color: "#1976d2", marginLeft: 8 }}>(Repeat Client)</span></div>
                <div style={{ fontSize: 13, color: "#666" }}>IE — Ireland</div>
              </div>
              <div style={{ fontSize: 15, color: "#020202ff", marginBottom: 10 }}>&ldquo;Himan has always been cooperative.&rdquo;</div>
              <div style={{ display: "flex", gap: 16, fontSize: 13, color: "#444", alignItems: "center" }}>
                <div><strong>Price:</strong> Up to US$50</div>
                <div><strong>Duration:</strong> 4 days</div>
                <div><strong>Gig:</strong> Astrology &amp; Horoscope</div>
              </div>
            </div>

            <div style={{ padding: 18, borderRadius: 10, background: "linear-gradient(180deg,#fff,#fffefb)", boxShadow: "0 4px 18px rgba(0,0,0,0.04)", border: "1px solid #efe9df" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>sherryghaderi</div>
                <div style={{ fontSize: 13, color: "#666" }}>DE — Germany</div>
              </div>
              <div style={{ fontSize: 15, color: "#222", marginBottom: 10 }}>&ldquo;Everything was fine 🙏&rdquo;</div>
              <div style={{ display: "flex", gap: 16, fontSize: 13, color: "#444", alignItems: "center" }}>
                <div><strong>Price:</strong> Up to US$50</div>
                <div><strong>Duration:</strong> 1 day</div>
                <div><strong>Gig:</strong> Numerology</div>
              </div>
              <div style={{ marginTop: 10, fontSize: 12, color: "#888" }}>5 • 9 months ago</div>
            </div>

            <div style={{ padding: 18, borderRadius: 10, background: "linear-gradient(180deg,#fff,#fffefc)", boxShadow: "0 4px 18px rgba(0,0,0,0.04)", border: "1px solid #e9efe9" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>natsukisato <span style={{ fontWeight: 600, fontSize: 12, color: "#1976d2", marginLeft: 8 }}>(Repeat Client)</span></div>
                <div style={{ fontSize: 13, color: "#666" }}>JP — Japan</div>
              </div>
              <div style={{ fontSize: 15, color: "#222", marginBottom: 10 }}>&ldquo;He responded quickly this time as well.&rdquo;</div>
              <div style={{ display: "flex", gap: 16, fontSize: 13, color: "#444", alignItems: "center" }}>
                <div><strong>Price:</strong> Up to US$50</div>
                <div><strong>Duration:</strong> 4 days</div>
                <div><strong>Gig:</strong> Astrology &amp; Horoscope</div>
              </div>
              <div style={{ marginTop: 10, fontSize: 12, color: "#888" }}>5 • 1 year ago</div>
            </div>

            <div style={{ padding: 18, borderRadius: 10, background: "linear-gradient(180deg,#fff,#fffefc)", boxShadow: "0 4px 18px rgba(0,0,0,0.04)", border: "1px solid #efeef6" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>Petra4</div>
                <div style={{ fontSize: 13, color: "#666" }}>CY — Cyprus</div>
              </div>
              <div style={{ fontSize: 15, color: "#222", marginBottom: 10 }}>&ldquo;Excellent service, thanks&rdquo;</div>
              <div style={{ display: "flex", gap: 16, fontSize: 13, color: "#444", alignItems: "center" }}>
                <div><strong>Price:</strong> Up to US$50</div>
                <div><strong>Duration:</strong> 4 days</div>
                <div><strong>Gig:</strong> (not specified)</div>
              </div>
              <div style={{ marginTop: 10, fontSize: 12, color: "#888" }}>5 • 1 year ago</div>
            </div>
            <div style={{ padding: 18, borderRadius: 10, background: "linear-gradient(180deg,#fff,#fffefc)", boxShadow: "0 4px 18px rgba(0,0,0,0.04)", border: "1px solid #efeef6" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>kabbalahscribe <span style={{ fontWeight: 600, fontSize: 12, color: "#1976d2", marginLeft: 8 }}>(Repeat Client)</span></div>
                <div style={{ fontSize: 13, color: "#666" }}>US — United States</div>
              </div>
              <div style={{ fontSize: 15, color: "#222", marginBottom: 10 }}>&ldquo;Always a delight to work with this astrologer and so will continue to seek his advice.&rdquo;</div>
              <div style={{ display: "flex", gap: 16, fontSize: 13, color: "#444", alignItems: "center" }}>
                <div><strong>Price:</strong> Up to US$50</div>
                <div><strong>Duration:</strong> 3 days</div>
                <div><strong>Gig:</strong> Astrology &amp; Horoscope</div>
              </div>
              <div style={{ marginTop: 10, fontSize: 12, color: "#888" }}>5 • 1 year ago</div>
            </div>
          </div>
          <div style={{ textAlign: "center", marginTop: 12 }}>
            <a href="https://www.fiverr.com/himanshutiwari" target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", fontWeight: 600 }}>
              View all 250 reviews on Fiverr
            </a>
          </div>
        </HomeRow>
 
<HomeRow
  imgSrc="/images/Naseeb.JPG"
  imgAlt="Image 1"
  id="naseeb-section"
>
  Astrology is not Fortune telling, it is divination. Jyotish = Jyoti + Ish.
  Jyoti means light and Ish means God (Ishwara). So Jyotish literally means the Light of God. Please be reminded that Jyotishavidya readings are designed as educational learnings for students of the vidya who wish to improve their divinatory skills. Jyotishavidya readings are not fortune-telling and Jyotisha tradition offers no moral judgments.
  Instead, It means Jyotisha only tells you what is happening in your life, what energies are active, and what direction things are moving. It does not say you are good or bad. It does not give blame or praise. It only shows the situation, so you can understand it and make better choices.
</HomeRow>

<HomeRow
  imgSrc="/images/Naseeb1.jpg"
  imgAlt="Image 2"
  id="naseeb1-section"
>
  The text in Nepali: "भाग्य कसैको पेवा होइन"
Simple English (Positive version):
"Everyone can create their own fortune"
Positive Meaning:

Everyone has equal opportunity for success
You can build your own luck through effort
Good things are possible for anyone
Your hard work creates your bright future
Believe in yourself - success is within your reach!
</HomeRow>

<HomeRow
  imgSrc="/images/Himanshu-Tiwari1.jpg"
  imgAlt="Himanshu Tiwari"
  imgStyle={{ height: '416px', maxHeight: '416px', width: '100%', maxWidth: 546, objectFit: 'cover' }}
  id="himanshu-section"
>
  <h1 className="home-title" id="himanshu-section">
    Top-Rated Psychic, Astrology, Numerology, Horary & Tarot Readings in the USA — Himanshu Tiwari, Delivering Insight for Over 10 Years
  </h1>
  <h2 className="home-subtitle">
    Jyotishavidya, Astrology, Tarot & More by Himanshu Tiwari
  </h2>
  <p>Huge following • Trusted reviews • Relationship & career expert</p>
  <p className="home-desc">
    Experience accurate psychic readings, astrology insights, and tarot guidance from one of the best online psychics in the USA. Himanshu Tiwari offers Jyotishavidya, astrology, and tarot services to help you find clarity and direction.
  </p>
  {loggedInUser && (
    <p
      style={{
        fontWeight: 800,
        color: "#0b1f16",
        margin: "0 0 18px",
        fontSize: "clamp(1.7rem, 3.6vw, 2.6rem)",
        letterSpacing: "0.2px",
        padding: "18px 20px",
        borderRadius: 14,
        border: "1px solid #b9e7c9",
        background:
          "linear-gradient(180deg, rgba(234, 250, 235, 0.98) 0%, rgba(223, 246, 228, 0.98) 100%)",
        boxShadow: "0 8px 20px rgba(29, 191, 115, 0.14)",
      }}
    >
      Welcome back, {loggedInUser.name || loggedInUser.email}
    </p>
  )}
  <div className="home-btn-row">
    <button
      className="profile-btn"
      onClick={handlePrimaryCta}
    >
      Order Now on Chat Services
    </button>
    {loggedInUser && (
      <>
        <Link href="/profile">
          <button className="profile-btn">View Profile</button>
        </Link>
        <Link href="/services">
          <button className="profile-btn">View Chat/Call Services</button>
        </Link>
        <button
          className="profile-btn"
          onClick={() => {
            localStorage.clear();
            clearBrowserAheadTerraJwt(window);
            window.dispatchEvent(new Event("aheadterra:auth-changed"));
            signOut({ callbackUrl: "/" });
          }}
        >
          Logout
        </button>
      </>
    )}
  </div>
  {!loggedInUser && (
    <ul style={{ marginTop: 14, paddingLeft: 20, color: "#0b2a55", lineHeight: 1.6 }}>
      <li>Save your Jyotishavidya questions for later replies.</li>
      <li>Unlock the Services page and start chat instantly.</li>
      <li>Receive Dropbox delivery updates in one dashboard.</li>
    </ul>
  )}
  <div className="home-auth-row">
    <button
      className="profile-btn profile-btn-google-blue"
      onClick={() => signIn("google", { callbackUrl: "https://aheadterra.com/how-to-order" })}
    >
      <img
        src="https://developers.google.com/identity/images/g-logo.png"
        alt="Google logo"
        className="profile-google-logo"
      />
      Continue with Google
    </button>
    <div className="home-auth-btns">
      <Link href="/login">
        <button className="profile-btn profile-btn-outline">
          Log in
        </button>
      </Link>
      <Link href="/signup">
        <button className="profile-btn profile-btn-outline">
          Sign up
        </button>
      </Link>
    </div>
  </div>
  <div className="home-social-row">
    <a
      href="https://www.fiverr.com/himanshutiwari"
      target="_blank"
      rel="noopener noreferrer"
      className="profile-btn profile-btn-outline"
    >
      Fiverr Profile
    </a>
    <a
      href="https://www.youtube.com/@ himanshutiwari8855"
      target="_blank"
      rel="noopener noreferrer"
      className="profile-btn profile-btn-outline"
    >
      YouTube Channel
    </a>
    <a
      href="https://www.linkedin.com/in/himanshu-tiwari-b32a602b/"
      target="_blank"
      rel="noopener noreferrer"
      className="profile-btn profile-btn-outline"
    >
      LinkedIn
    </a>
    <a
      href="https://www.facebook.com/himanshuactive/"
      target="_blank"
      rel="noopener noreferrer"
      className="profile-btn profile-btn-outline"
    >
      Facebook (Personal)
    </a>
    <a
      href="https://www.facebook.com/vedicindianastrology/"
      target="_blank"
      rel="noopener noreferrer"
      className="profile-btn profile-btn-outline"
    >
      Facebook Page
    </a>
    <a
      href="https://www.facebook.com/groups/748009425400227"
      target="_blank"
      rel="noopener noreferrer"
      className="profile-btn profile-btn-outline"
    >
      Facebook Group
    </a>
    <a
      href="https://x.com/himanshusocial"
      target="_blank"
      rel="noopener noreferrer"
      className="profile-btn profile-btn-outline"
    >
      X Profile
    </a>
  </div>
  {showAuthPrompt && (
    <div className="auth-modal-backdrop">
      <div className="auth-modal">
        <h3 style={{ marginBottom: 8 }}>Create your AheadTerra account</h3>
        <p style={{ marginBottom: 16, color: "#4a6071" }}>
          Sign in to book readings, upload birth data, and get Dropbox links.
        </p>
        <button
          className="profile-btn profile-btn-google-blue"
          onClick={() => handleAuth("google")}
        >
          <img src="https://developers.google.com/identity/images/g-logo.png" alt="" className="profile-google-logo" />
          Continue with Google
        </button>
        <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
          <button className="profile-btn profile-btn-outline" onClick={() => handleAuth("login")}>
            Log in
          </button>
          <button className="profile-btn profile-btn-outline" onClick={() => handleAuth("signup")}>
            Sign up
          </button>
        </div>
        <button className="profile-btn" style={{ marginTop: 14, background: "#eee", color: "#333" }} onClick={() => setShowAuthPrompt(false)}>
          Maybe later
        </button>
      </div>
    </div>
  )}
</HomeRow>
<HomeRow
  label="12 Houses"
  imgSrc="/images/12-house4.JPG"
  imgAlt="12 Houses"
  id="12-houses-section"
  imgStyle={{
    width: "100%",
    height: "100%",
    objectFit: "fill",
    borderRadius: "12px",
    background: "#fff",
    display: "block",
    margin: "0 auto",
  }}
>
  <h2>
    <a
      href="https://barbarapijan.com/bpa/Bhava/0_Bhava_mainpage.htm"
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: "#1976d2", textDecoration: "underline" }}
    >
      12 Houses
    </a>
  </h2>
  <p>Houses 1 to 12</p>
  <ol>
    <li>
      <a href="/10" target="_self" rel="noopener noreferrer">
        1st House – Lagna / Tanu Bhava – The First House is about your self, body, identity, and health (लग्न, तनु, स्वभाव).
      </a>
      – It shows your personality, vitality, appearance, confidence, and the first impression you create.
      Lagna Bhava is the foundation of the chart — your nature (स्वभाव) and how you begin your life path.
    </li>
    <li>
      <a href="/11" target="_self" rel="noopener noreferrer">
       2nd House – Dhana / Kutumb Bhava – The Second House is about your wealth, family, and voice (धन, कुटुम्ब, वाणी).
      </a>
       – It shows your money, savings, speech, face, beauty, food habits, and family background.
       Dhana Bhava or Second Bhava is Kutumb Bhava — your family and the things you own. It explains your wealth, early learning, values, and how sweet or strong your voice is.              </li>
       <li>
      <a href="/12" target="_self" rel="noopener noreferrer">
        3rd House – Sahaja Bhava
      </a>
      – Governs siblings, courage, and communication.
      Effort, courage, skills, and progress through one’s own actions. An Upachaya house that grows with time.
प्    रयास, साहस, कौशल, और अपने कर्मों से प्रगति। यह उपचय भाव है जो समय के साथ बढ़ता है।
    </li>
    <li>
      <a href="/13" target="_self" rel="noopener noreferrer">
        4th House – Sukha Bhava
      </a>
      – Governs home, mother, father (पिता), peace, emotions, and property.
      Inner happiness, emotional security, and foundation of life.
     गृह, माता-पिता, सुख, मन की शांति और संपत्ति का भाव।
    </li>
       <li>
      <a href="/14" target="_self" rel="noopener noreferrer">
        5th House – Putra Bhava
      </a>
      – Governs children, creativity, and intelligence.
      Joy, learning, romance, self-expression, and the fruits of past actions.<br />
      संतान, रचनात्मकता, बुद्धि, शिक्षा, प्रेम, और आत्म-अभिव्यक्ति का भाव।
    </li>
    <li>
      <a href="/15" target="_self" rel="noopener noreferrer">
        6th House – Ari (Enemy) Bhava
      </a>
      – Governs enemies, disease, debt, service, and daily work. Struggle, discipline, healing, competition, problem-solving, and victory over obstacles.
       शत्रु, रोग, ऋण, सेवा, नौकरी, संघर्ष, अनुशासन, उपचार, प्रतिस्पर्धा और बाधाओं पर विजय का भाव।
    </li>
    <li>
      <a href="/16-7th-house-marriage-vedic-astrology" target="_self" rel="noopener noreferrer">
        7th House – Yuvati (Union) Bhava
      </a>
      – Governs marriage, spouse, partnerships, contracts, public dealings, clients, and open enemies. Union, commitment, cooperation, agreements, conflicts with others, and one-to-one relationships.
       विवाह, जीवनसाथी, साझेदारी, अनुबंध, सार्वजनिक संबंध, ग्राहक और प्रत्यक्ष शत्रु — मेल-मिलाप, प्रतिबद्धता, सहयोग, समझौते और आमने-सामने के संबंधों का भाव।
    </li>
    <li>
      <a href="/18" target="_self" rel="noopener noreferrer">
        8th House – Randhra Bhava
      </a>
      – Governs longevity, transformation, and mysteries.
    </li>
    <li>
      <a href="/19" target="_self" rel="noopener noreferrer">
        9th House – Dharma Bhava
      </a>
      – Governs fortune, dharma, and higher learning.
    </li>
    <li>
      <a href="/20" target="_self" rel="noopener noreferrer">
        10th House – Karma Bhava
      </a>
      – Governs career, status, and achievements.
    </li>
    <li>
      <a href="https://barbarapijan.com/bpa/Bhava/11labha_bhava.htm" target="_blank" rel="noopener noreferrer">
        11th House – Labha Bhava
      </a>
      – Governs gains, aspirations, and friendships.
    </li>
    <li>
      <a href="https://barbarapijan.com/bpa/Bhava/12vyaya_bhava.htm" target="_blank" rel="noopener noreferrer">
        12th House – Vyaya Bhava
      </a>
      – Indicates losses, expenses, and liberation.
    </li>
  </ol>
</HomeRow>
  
<HomeRow
  label="Nine Planets"
  imgSrc="/images/9-planets.png"
  imgAlt="Nine Planets"
  id="nine-planets-section"
  imgStyle={{
    width: "100%",
    maxWidth: 340,
    height: 320,
    maxHeight: 320,
    objectFit: "contain",
    borderRadius: "12px",
    background: "#fff",
    display: "block",
    margin: "0 auto",
  }}
>
  <h2>
    <a href="/9-graha-in-jyotisha-main-page" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>
      Nine Planets (Quick Overview)
    </a>
  </h2>
  <p>
    To avoid duplicate content across pages, this section keeps a concise summary only. Read the full structured guide on the dedicated
    <a href="/9-graha-in-jyotisha-main-page" style={{ marginLeft: 4, color: "#1976d2", fontWeight: 800 }}>
      9-graha-in-jyotisha Main Page
    </a>
    .
  </p>
  <p>
    Navagraha: Surya, Chandra, Budha, Shukra, Kuja, Guru, Shani, Rahu, Ketu.
  </p>
  <p>
    Reference lineage note:
    <a
      href="https://barbarapijan.com/bpa/bAstrHom.htm#Planets"
      target="_blank"
      rel="noopener noreferrer"
      style={{ marginLeft: 4, color: "#1976d2", textDecoration: "underline" }}
    >
      Barbara Pijan - planets index
    </a>
  </p>
</HomeRow>

<HomeRow
  label="Gochara Transit"
  imgSrc="/images/nakshatra-wheel.png"
  imgAlt="Gochara transit movement"
  id="gochara-transit-section"
  imgStyle={{
    width: "100%",
    maxWidth: 340,
    height: 260,
    maxHeight: 260,
    objectFit: "contain",
    borderRadius: "12px",
    background: "#fff",
    display: "block",
    margin: "0 auto",
  }}
>
  <h2>
    <a href="/gochara-transit-main-page" style={{ color: "#1976d2", textDecoration: "underline" }}>
      Gochara Transit (Main Page)
    </a>
  </h2>
  <p>
    This section summarizes how graha transit timing is read with natal promise and active dasha periods.
  </p>
  <p>
    Start with slow movers first: Shani, Guru, and Rahu-Ketu, then refine with house and sign transit context.
  </p>
  <p>
    Open full page:
    <a href="/gochara-transit-main-page" style={{ marginLeft: 4, color: "#1976d2", fontWeight: 800 }}>
      gochara-transit main page
    </a>
    .
  </p>
</HomeRow>

<HomeRow
  label="Who is AheadTerra?"
  imgSrc="/images/Earth_flag.jpg"
  imgAlt="AheadTerra - Earth"
  id="earth-section"
  imgStyle={{
    width: "100%",
    maxWidth: 340,
    height: 220,
    maxHeight: 220,
    objectFit: "contain",
    borderRadius: "12px",
    background: "#fff",
    display: "block",
    margin: "0 auto",
  }}
>
  <h2>Who is AheadTerra?</h2>
  <p>
    Terra is a Latin word for Earth. "AheadTerra" symbolizes moving forward on Earth, embracing knowledge, growth, and a global perspective. The name reflects a vision of progress and connection for everyone on our planet.
  </p>
</HomeRow>
<HomeRow
  label="Who is Himanshu Tiwari"
  imgSrc="/images/Himanshu-Tiwari.jpg"
  imgAlt="Who is Himanshu Tiwari"
  id="who-himanshu-section"
  imgStyle={{
    width: "100%",
    maxWidth: 546,
    height: '416px',
    maxHeight: '416px',
    objectFit: "contain",
    borderRadius: "12px",
    background: "#fff",
    display: "block",
    margin: "0 auto",
  }}
>
   <h2 style={{ textAlign: "" }}>
    <Link href="# himanshu-section">
      <span style={{ color: "#1976d2", textDecoration: "underline" }}>
        Who is Himanshu Tiwari? 
      </span>
    </Link>
  </h2>
 
  <p style={{ textAlign: "right" }}>...</p>
</HomeRow>

<HomeRow
  imgSrc="/images/focus.jpg"
  imgAlt="Join AheadTerra"
  id="signup-reminder-section"
>
  <h2>Ready to request your reading?</h2>
  <p>Log in to save your birth details, track delivery dates, and message Himanshu directly.</p>
  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
    <button className="profile-btn" onClick={handlePrimaryCta}>Access Services</button>
    <button className="profile-btn profile-btn-outline" onClick={() => handleAuth("signup")}>Create account</button>
  </div>
</HomeRow>
<HomeRow
  label="How to order Jyotishavidya Readings?"
  imgSrc="/images/reading.jpg"
  imgAlt="How to order Jyotishavidya Readings?"
  id="how-to-order-section"
  imgStyle={{
    width: "100%",
    maxWidth: 340,
    height: 220,
    maxHeight: 220,
    objectFit: "contain",
    borderRadius: "12px",
    background: "#fff",
    display: "block",
    margin: "0 auto",
  }}
>
  <h2>
    <a
      href="https://astro.aheadterra.com/how-to-order"
      style={{ color: "#1976d2", textDecoration: "underline" }}
    >
      How to order Jyotishavidya Readings
    </a>
  </h2>
  <p>
    Click above to learn how to request your personalized Jyotishavidya reading from Himanshu Tiwari, including required information and contact details.
  </p>
</HomeRow>
<HomeRow
  imgSrc="/images/webdeveloper1.jpeg"
  imgAlt="समय का महत्व समझें"
  id="time-section"
  leftContent={
    <>
      <h2 style={{ color: "#1976d2", marginBottom: 8 }}>Understand the value of time. समय का महत्व समझें</h2>
      <p style={{ fontSize: 15, color: "#444" }}>
        "Understand the value of time."
      </p>
    </>
  }
>
  <p>
    Every single moment you have is an opportunity to take action, improve yourself, or learn something new.<br /><br />
    By choosing to use your time wisely and intentionally today, you are actively building a stronger, brighter future for yourself tomorrow.<br /><br />
    Never forget that time is your most valuable and limited resource—use it well.
  </p>
</HomeRow>

<HomeRow
  imgSrc="/images/person.jpg"
  imgAlt="वह व्यक्ति बनें जिसे आप खोजते हैं"
  id="person-section"
  leftContent={
    <>
      <h2 style={{ color: "#1976d2", marginBottom: 8 }}>Your Marriage and Relationship Success Starts With You! वह व्यक्ति बनें जिसे आप खोजते हैं</h2>
      <p style={{ fontSize: 15, color: "#444" }}>
        "Your Marriage and Relationship Success Starts With You: Become the person you seek. <br />"
      </p>
    </>
  }
>
  <p>
    The best way to attract a truly loving, supportive, and dedicated partner is to first cultivate those very qualities within yourself.<br /><br />
    If you desire a partner who is kind, successful, and emotionally intelligent, focus your energy on becoming more kind, successful, and emotionally intelligent yourself.<br /><br />
    This process of self-improvement prepares you not only for marriage but also to maintain a strong and fulfilling relationship.
  </p>
</HomeRow>


<HomeRow
  id="career-section"
  imgSrc="/images/career.jpg"
  imgAlt="करियर D-9 से: हुनर ही सच्ची संपत्ति है"
  //id="career-section"   // Remove id here for test
  leftContent={
    <>
      <h2 style={{ color: "#1976d2", marginBottom: 8 }}>
        💰 Career in D-9: Skill is a True Form of Wealth
        💰 करियर D-9 से: हुनर ही सच्ची संपत्ति है
      </h2>
      <p style={{ fontSize: 15, color: "#444" }}>
        💰 Career in D-9: Skill is a True Form of Wealth
      </p>
    </>
  }
>
  <p>
    Your Profession, Career, and Vocation are primarily seen through the 10th house of the Navamsha Chart (D-9). Having a good skill or trade is a form of wealth; it supports you, feeds you, and provides stability. Even if you have held a variety of jobs, there is often a consistent theme running through your professional life.
  </p>
  <p>
    If the planet ruling the 10th Navamsha is weak or Combust in the main chart (D-1), your career fame and recognition will not be very strong, even if that planet is otherwise well-placed in the D-1 chart. However, the presence of <b>ANY planet</b> in the 10th house of the Navamsha Varga often leads to a well-defined and publicly recognized career. (A famous example is former President George Bush POTUS-43, see for a huge Simha planetary grouping in the 10th house of his D-9 chart.)
  </p>
</HomeRow>


<HomeRow
  label="My Best Sellers"
  imgSrc="/images/bestsellers.jpeg"
  imgAlt="Himanshu Tiwari Best Seller Gigs"
  id="best-seller-section"
  imgStyle={{
    width: "100%",
    maxWidth: 360,
    height: 340,
    maxHeight: 340,
    objectFit: "cover",
    borderRadius: "12px",
    background: "#fff",
    display: "block",
    margin: "0 auto",
  }}
>
  <h2>Himanshu Tiwari: My Best-Selling Fiverr Readings</h2>
  <p>
    Trusted by clients worldwide for precise Vedic astrology and relationship insights. These services remain consistently booked because they deliver detailed, my own research-backed guidance drawing from:
  </p>
  <p className="best-seller-inline-cta">
    These two bestseller gigs stay open for bookings:
    <a
      href="https://www.fiverr.com/himanshutiwari/predict-your-future-using-vedic-astrology-jyotish"
      target="_blank"
      rel="noopener noreferrer"
    >
      🔮 Predict Your Future (Jyotish)
    </a>
    <span>·</span>
    <a
      href="https://www.fiverr.com/himanshutiwari/predict-and-forecast-information-about-your-spouse"
      target="_blank"
      rel="noopener noreferrer"
    >
      💍 Forecast Your Spouse Insights
    </a>
  </p>
  <ul style={{ marginTop: 10, paddingLeft: 20 }}>
    <li>Classical Vedic astrology (Jyotishavidya) principles</li>
    <li>Personalized horoscope analysis</li>
    <li>Relationship compatibility insights</li>
    <li>Career and finance guidance</li>
    <li>Spiritual growth and life purpose readings</li>
  </ul>
  <p id= "mars-section" style={{ marginTop: 10 }}>
    Every consultation brings fresh perspectives for life's ever-changing journey—because while certain moments in life pass and never return, new opportunities and challenges always emerge. Like humanity's Mars missions reaching unprecedented frontiers, your path forward holds possibilities you've never encountered before.
  </p>
  <p id="mars-section1" style={{ marginTop: 16, fontWeight: 600, lineHeight: 1.6 }}>
    <strong>
      “A trip to Mars normally takes about 6–9 months. Future human missions are expected in the late 2030s or early 2040s, and they will take the same travel time. The good news is that human travel to Mars is becoming more real every year. Rockets are getting stronger, life-support systems are improving, and both NASA and SpaceX are making fast progress. For the first time in history, humans have a real chance to walk on Mars in our lifetime.”
    </strong>
  </p>
  <p style={{ marginTop: 8, color: "#0d366e" }}>
    Follow the breakthroughs at{" "}
    <a href="https://www.nasa.gov/" target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>
      NASA
    </a>{" "}
    and{" "}
    <a href="https://www.spacex.com/" target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>
      SpaceX
    </a>{" "}
    as they bring Mars within reach.
  </p>
  <div className="best-seller-gallery">
    <figure className="best-seller-card">
      <a
        href="https://www.fiverr.com/himanshutiwari/predict-your-future-using-vedic-astrology-jyotish"
        target="_blank"
        rel="noopener noreferrer"
        className="home-link-chip best-seller-link"
      >
        🔮 Predict Your Future with Vedic Astrology (Jyotish)
      </a>
      <img src="/images/mars-valley.jpg" alt="Visit the Mars Valley poster"  />
      <figcaption>Exclusive 2014 NASA Space Tour Poster</figcaption>
    </figure>
    <figure className="best-seller-card">
      <a
        href="https://www.fiverr.com/himanshutiwari/predict-and-forecast-information-about-your-spouse"
        target="_blank"
        rel="noopener noreferrer"
        className="home-link-chip best-seller-link"
      >
        💍 Predict & Forecast Information About Your Spouse
      </a>
      <img src="/images/mars-spacecraft.jpg" alt="Mars mission spacecraft" />
      <figcaption>Mars mission spacecraft</figcaption>
    </figure>
  </div>
</HomeRow>

<HomeRow
  label="Jyotisha Topics"
  imgSrc="/images/jyotisha-topics.jpg"
  imgAlt="Jyotisha overview"
  id="jyotisha-topics-section"
>
  <h2>
    <a
      href="https://barbarapijan.com/bpa/bAstrHom.htm"
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: "#1976d2", textDecoration: "underline" }}
    >
      Explore Jyotisha Topics
    </a>
  </h2>
  <ul style={{ paddingLeft: 20, lineHeight: 1.6 }}>
    <li>
      <a href="https://barbarapijan.com/bpa/Graha/1Graha_mainpage.htm" target="_blank" rel="noopener noreferrer">
        9 Graha = 7 classical planets plus Rahu–Ketu
      </a>
    </li>
    <li>
      <a href="https://barbarapijan.com/bpa/Rashi_Lagna/1Rashi_MainPage.htm" target="_blank" rel="noopener noreferrer">
        12 Rashi = 12 zodiacal signs
      </a>
    </li>
    <li>
      <a href="https://barbarapijan.com/bpa/Bhava/0_Bhava_mainpage.htm" target="_blank" rel="noopener noreferrer">
        12 Bhava = 12 houses
      </a>
    </li>
    <li>
      <a href="https://barbarapijan.com/bpa/Amsha/karaka_bhava_NamaAdhipati.htm" target="_blank" rel="noopener noreferrer">
        Names of the 12 houses in Sanskrit and English
      </a>
    </li>
    <li>
      <a href="https://barbarapijan.com/bpa/bAstrHom.htm#twenty-seven%20nakshtras" target="_blank" rel="noopener noreferrer">
        27 Nakshatra (lunar constellations)
      </a>
    </li>
    <li>
      <a href="https://barbarapijan.com/bpa/Graha/Chandra/Chandra_index_27_nakshatra.htm" target="_blank" rel="noopener noreferrer">
        Chandra in 27 Nakshatra
      </a>
    </li>
    <li>
      <a href="https://barbarapijan.com/bpa/Graha/Chakra_planets.htm" target="_blank" rel="noopener noreferrer">
        Chakra references
      </a>
    </li>
    <li>
      <a href="/gochara-transit-main-page">
        Gochara = transit movement across rashi and bhava (internal guide)
      </a>
    </li>
    <li>
      <a href="https://barbarapijan.com/bpa/VimshottariDasha/1VimshottariDasha_mainpage.htm" target="_blank" rel="noopener noreferrer">
        Vimshottari Dasha Timeline
      </a>
    </li>
  </ul>
</HomeRow>
<HomeRow
  label="27 Nakshatra"
  imgSrc="/images/nakshatra-wheel.png"
  imgAlt="Lunar houses"
  id="nakshatra-section"
>
  <h2>
    <a
      href="https://barbarapijan.com/bpa/bAstrHom.htm#twenty-seven%20nakshtras"
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: "#1976d2", textDecoration: "underline" }}
    >
      27 Nakshatra — lunar houses / lunar constellations
    </a>
  </h2>
  <ol style={{ paddingLeft: 20, lineHeight: 1.6 }}>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/01ashvini.htm" target="_blank" rel="noopener noreferrer">Aśvini – Dasra</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/02bharani.htm" target="_blank" rel="noopener noreferrer">Bharani – Yamuna</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/03krittika.htm" target="_blank" rel="noopener noreferrer">Kṛttikā – Pleiades</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/04rohini.htm" target="_blank" rel="noopener noreferrer">Rohiṇī – Aldebaran</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/05mrigashira.htm" target="_blank" rel="noopener noreferrer">Mrigashiras – Invaka</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/06ardra.htm" target="_blank" rel="noopener noreferrer">Arudra – Betelgeuse</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/07punarvasu.htm" target="_blank" rel="noopener noreferrer">Punarvasu – Yamaka</a></li>
    <li><a href="/17" target="_self" rel="noopener noreferrer">Pushya – Sidhya </a> - Ever Progressing Pushya</li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/09azlesa.htm" target="_blank" rel="noopener noreferrer">Aśleṣa – Naga</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/10magha.htm" target="_blank" rel="noopener noreferrer">Magha – Regulus</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/11purvaphalguni.htm" target="_blank" rel="noopener noreferrer">Pūrvaphalgunī – Yonī</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/12uttaraphalguni.htm" target="_blank" rel="noopener noreferrer">Uttaraphalgunī – Aryaman</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/13hasta.htm" target="_blank" rel="noopener noreferrer">Hasta – Savitri</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/14chitra.htm" target="_blank" rel="noopener noreferrer">Chitra – Spica</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/15swati.htm" target="_blank" rel="noopener noreferrer">Svati – Arcturus</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/16visaka.htm" target="_blank" rel="noopener noreferrer">Viśākha – Rādhā</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/17anuradha.htm" target="_blank" rel="noopener noreferrer">Anuradha – Maitreya</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/18jyestha.htm" target="_blank" rel="noopener noreferrer">Jyeṣṭha – Antares</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/19mula.htm" target="_blank" rel="noopener noreferrer">Mula – Nirṛti</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/20purvazadha.htm" target="_blank" rel="noopener noreferrer">Pūrvāṣāḍhā – Apah</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/21uttarazadha.htm" target="_blank" rel="noopener noreferrer">Uttarāṣāḍha – Vaishva</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/22shravana.htm" target="_blank" rel="noopener noreferrer">Śrāvaṇa – Hari</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/23dhaniztha.htm" target="_blank" rel="noopener noreferrer">Dhaniṣṭha – Delphinus</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/24shatataraka.htm" target="_blank" rel="noopener noreferrer">Sadachbia – Varuna</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/25purvabhadra.htm" target="_blank" rel="noopener noreferrer">Pūrvābhādra – Pegasus</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/26uttarabhadra.htm" target="_blank" rel="noopener noreferrer">Uttarabhadra – Andromeda</a></li>
    <li><a href="https://barbarapijan.com/bpa/Nakshatra_radical/27revati.htm" target="_blank" rel="noopener noreferrer">Revatī – Pushana</a></li>
  </ol>
</HomeRow>

 {/* AheadTerra FAQ placed here after the Nakshatra list (second-last row) */}
  {(() => {
    const FAQ_ITEMS = [
      { question: "Are AheadTerra readings free?", answer: "Some tools and one-card draws on AheadTerra are free. Full, long-form readings and premium spreads require payment; details appear on the specific service page and during checkout." },
      { question: "How do I order a reading?", answer: "Visit the Services page, choose a reading type, and follow the checkout steps. You'll receive confirmation and delivery details by email. For guidance, see the How to Order page." },
      { question: "What payment methods do you accept?", answer: "We accept PayPal for most services; some offerings may support card payments via PayPal checkout. Receipts are emailed after successful payment." },
      { question: "Is my personal data private?", answer: "Yes. We only use your email and session data to deliver readings, receipts, and service updates. We do not sell your private data — read the full Privacy Policy for details." },
      { question: "How long until I receive my reading?", answer: "Delivery times vary by service and queue. Typical turnarounds are shown on each service page; you'll receive an estimated delivery date after purchase." },
      { question: "Can I request revisions or follow-ups?", answer: "Yes — many services include follow-up clarifications. Check the specific service description for revision policies and any limits." },
      { question: "Do you offer refunds?", answer: "Refund policies depend on the selected service. Contact us via email for assistance; we'll review requests per the Terms & Conditions." },
      { question: "How do session codes work?", answer: "Session codes unlock premium features or longer spreads. After purchase you'll receive the code by email, which can be applied during the interactive session." },
      { question: "Who provides the readings?", answer: "Readings and content on AheadTerra are authored and delivered by Himanshu Tiwari. Biographical notes and credentials are available on the Home page." },
      { question: "How can I contact support?", answer: "Email us at himanshu@aheadterra.com for questions about orders, privacy, or site issues. For urgent matters mention your order ID in the message." },
    ];

    return (
      <HomeRow label="Frequently Asked Questions" imgSrc="/images/faq1.jpeg" imgAlt="FAQ" id="faq-section">
        <FAQAccordion items={FAQ_ITEMS} />
      </HomeRow>
    );
  })()}



<HomeRow
  imgSrc="/images/signup-reminder.jpg"
  imgAlt="Join AheadTerra"
  id="signup-reminder-section"
>
  <h2>Ready to request your reading?</h2>
  <p>Log in to save your birth details, track delivery dates, and message Himanshu directly.</p>
  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
    <button className="profile-btn" onClick={handlePrimaryCta}>Access Services</button>
    <button className="profile-btn profile-btn-outline" onClick={() => handleAuth("signup")}>Create account</button>
  </div>
</HomeRow>
      </div>

      {!loggedInUser && (
        <>
          {!showSignupReminder ? (
            <button
              type="button"
              onClick={handleShowReminderNow}
              aria-label="Show signup reminder"
              style={{
                position: "fixed",
                bottom: 24,
                right: 16,
                border: "1px solid #5b7ca0",
                borderRadius: "999px 0 0 999px",
                padding: "9px 14px",
                background: "#0f172a",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
                zIndex: 1000,
                boxShadow: "0 10px 24px rgba(0,0,0,0.22)",
              }}
            >
              Show Sync
            </button>
          ) : (
            <div
              style={{
                position: "fixed",
                bottom: 24,
                right: 16,
                width: "min(420px, calc(100% - 32px))",
                maxHeight: "calc(100vh - 48px)",
                overflowY: "auto",
                zIndex: 1000,
                padding: "18px 20px 24px",
                borderRadius: 12,
                background: "linear-gradient(135deg, #e0f2ff 0%, #f5fbff 100%)",
                border: "1px solid #b3e0ff",
                boxShadow: "0 12px 30px rgba(0,0,0,0.18)",
              }}
            >
              <button
                onClick={handleDismissReminder}
                style={{
                  border: "1px solid #5b7ca0",
                  background: "#0f172a",
                  color: "#fff",
                  borderRadius: 999,
                  padding: "4px 10px",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  float: "right",
                  lineHeight: 1,
                }}
                aria-label="Hide reminder"
              >
                Hide
              </button>
              <strong style={{ color: "#0d5cab", fontSize: "1rem" }}>Stay in sync with AheadTerra ({signupReminderSeconds}s)</strong>
              <p style={{ margin: "6px 0 12px 0", color: "#24445a" }}>
                Sign up, log in, or continue with Google to access personalized Jyotishavidya services.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <Link href="/signup">
                  <button className="profile-btn profile-btn-outline" style={{ flex: 1 }}>Sign up</button>
                </Link>
                <Link href="/login">
                  <button className="profile-btn profile-btn-outline" style={{ flex: 1 }}>Log in</button>
                </Link>
                <button
                  className="profile-btn profile-btn-google-blue"
                  style={{ width: "100%" }}
                  onClick={() => signIn("google", { callbackUrl: "https://aheadterra.com/how-to-order" })}
                >
                  <img src="https://developers.google.com/identity/images/g-logo.png" alt="Google logo" className="profile-google-logo" />
                  Continue with Google
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
