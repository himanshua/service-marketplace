"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { compressToEncodedURIComponent } from "lz-string";

const UniversalShareBar = dynamic(() => import("../components/UniversalShareBar.jsx"), { ssr: false });

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const PAYPAL_MODE = (process.env.NEXT_PUBLIC_PAYPAL_MODE || "sandbox").toLowerCase();
const PAYPAL_CLIENT_ID =
  PAYPAL_MODE === "live"
    ? process.env.NEXT_PUBLIC_PAYPAL_LIVE_CLIENT_ID
    : process.env.NEXT_PUBLIC_PAYPAL_SANDBOX_CLIENT_ID;
const PAYPAL_CURRENCY = process.env.NEXT_PUBLIC_PAYPAL_CURRENCY || "USD";
const TAROT_FULL_PRICE = process.env.NEXT_PUBLIC_TAROT_FULL_PRICE || "25.00";
const PAYPAL_SDK_URL = PAYPAL_CLIENT_ID
  ? `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&currency=${PAYPAL_CURRENCY}`
  : null;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

const spreadCopy = {
  quick: {
    title: "Rapid Draw",
    description: "A single headline card to name today's focus.",
  },
  full: {
    title: "Full Spread Pulse",
    description: "Ten-card snapshot tuned for deep planning.",
  },
};

const majorArcanaEmojis = {
  fool: "🤹‍♀️",
  magician: "🪄",
  "high-priestess": "🌙",
  empress: "🌸",
  emperor: "🛡️",
  hierophant: "📜",
  lovers: "💞",
  chariot: "🚀",
  strength: "🦁",
  hermit: "🪔",
  "wheel-of-fortune": "🎡",
  justice: "⚖️",
  "hanged-man": "🪢",
  death: "🪦",
  temperance: "🏺",
  devil: "🪤",
  tower: "🌩️",
  star: "⭐",
  moon: "🌕",
  sun: "☀️",
  judgement: "🎺",
  world: "🌍",
};

const suitEmojis = {
  wands: "🔥",
  cups: "💧",
  swords: "🌬️",
  pentacles: "🌿",
};

const TAROT_THEME_OPTIONS = [
  { key: "love-relationships", label: "Love & Relationships", description: "Deepen connection and emotional dialogue." },
  { key: "marriage-family", label: "Marriage & Family", description: "Strengthen the home base and shared rituals." },
  { key: "career-work", label: "Career & Work", description: "Direct momentum into professional paths." },
  { key: "money-finance", label: "Money & Finance", description: "Stabilize resources and long-term security." },
  { key: "health-energy", label: "Health & Energy", description: "Choose the habits that sustain your vitality." },
  { key: "education-learning", label: "Education & Learning", description: "Absorb lessons and apply fresh knowledge." },
  { key: "children-fertility", label: "Children & Fertility", description: "Guide growth with steady warmth and patience." },
  { key: "travel-relocation", label: "Travel & Relocation", description: "Navigate transitions and new environments smoothly." },
  { key: "spiritual-growth", label: "Spiritual Growth", description: "Listen inward and honor intuitive nudges." },
  { key: "personal-growth-confidence", label: "Personal Growth & Confidence", description: "Amplify self-trust and bold expression." },
];

const TAROT_THEME_LOOKUP = TAROT_THEME_OPTIONS.reduce((acc, option) => {
  acc[option.key] = option;
  return acc;
}, {});

const numerologyThemes = {
  1: { lens: "new beginnings" },
  2: { lens: "partnership" },
  3: { lens: "expansion" },
  4: { lens: "stability" },
  5: { lens: "change" },
  6: { lens: "nurture" },
  7: { lens: "insight" },
  8: { lens: "power" },
  9: { lens: "completion" },
};

function getCardEmoji(card) {
  if (!card) return "✨";
  const slug = (card.slug || "").toLowerCase();
  if (card.arcana === "major") {
    return majorArcanaEmojis[slug] || "✨";
  }
  const name = (card.name || "").toLowerCase();
  if (name.includes("wand")) return suitEmojis.wands;
  if (name.includes("cup")) return suitEmojis.cups;
  if (name.includes("sword")) return suitEmojis.swords;
  if (name.includes("pentacle") || name.includes("coin")) return suitEmojis.pentacles;
  return "✨";
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatGmtTimestamp(isoString) {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  const month = MONTH_NAMES[date.getUTCMonth()] || "";
  const day = String(date.getUTCDate()).padStart(2, "0");
  const year = date.getUTCFullYear();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${month}/${day}/${year} ${hours}:${minutes} GMT`;
}

function calculateLiveNumerology(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const components = [
    date.getUTCDate(),
    date.getUTCMonth() + 1,
    date.getUTCFullYear(),
    date.getUTCHours(),
    date.getUTCMinutes(),
  ];
  const digits = components
    .map((value) => value.toString().split(""))
    .flat()
    .map((digit) => parseInt(digit, 10))
    .filter((digit) => Number.isFinite(digit));
  if (!digits.length) {
    return null;
  }
  const digitSum = digits.reduce((sum, digit) => sum + digit, 0);
  const number = digitSum > 0 ? ((digitSum - 1) % 9) + 1 : 9;
  const theme = numerologyThemes[number] || {};
  return {
    number,
    lens: theme.lens || "",
    timestamp: date.toISOString(),
  };
}

function buildShareFallbackImage(card, index) {
  const baseName = card?.name ? card.name : "Tarot Card";
  const postureText = card?.posture === "reversed" ? " (Reversed)" : "";
  const text = `${baseName}${postureText}`;
  const safeText = encodeURIComponent(text);
  return `https://dummyimage.com/600x900/f5f3ff/312e81.png&text=${safeText || `Card%20${index + 1}`}`;
}

function encodeSharePayload(payload) {
  try {
    const json = JSON.stringify(payload);
    const compressed = compressToEncodedURIComponent(json);
    if (compressed) {
      return compressed;
    }
    if (typeof window !== "undefined" && typeof window.btoa === "function") {
      const utf8Bytes = new TextEncoder().encode(json);
      let binary = "";
      utf8Bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
      });
      return window
        .btoa(binary)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/u, "");
    }
    if (typeof Buffer !== "undefined") {
      return Buffer.from(json, "utf8")
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/u, "");
    }
    return null;
  } catch (error) {
    console.error("Failed to encode share payload", error);
    return null;
  }
}

function buildCacheBuster(stamp) {
  const millis = Date.parse(stamp);
  if (Number.isFinite(millis)) {
    return Math.max(0, Math.floor(millis / 1000)).toString(36);
  }
  return Math.floor(Date.now() / 1000).toString(36);
}

function KeywordsHighlight({ cards }) {
  const mergedKeywords = useMemo(() => {
    if (!cards.length) return [];
    const seen = new Set();
    const collected = [];
    cards.forEach((card) => {
      (card.keywords || []).forEach((keyword) => {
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
        padding: "10px 14px",
        borderRadius: 10,
        background: "#f3f4f6",
        color: "#111827",
        fontSize: "0.95rem",
        lineHeight: 1.5,
      }}
    >
      <p style={{ margin: 0, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <strong style={{ fontSize: "0.9rem", letterSpacing: "0.08em" }}>Themes in play:</strong>
        <span style={{ display: "inline", color: "#3730a3", fontSize: "0.9rem" }}>
          {mergedKeywords.join(" · ")}
        </span>
      </p>
    </div>
  );
}

export default function PickACardTarotClient() {
  const [spreadKey, setSpreadKey] = useState(null);
  const [cards, setCards] = useState([]);
  const [shuffling, setShuffling] = useState(false);
  const [sessionToken, setSessionToken] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [paypalReady, setPaypalReady] = useState(false);
  const [isInitializingPayPal, setIsInitializingPayPal] = useState(false);
  const [isCapturingPayment, setIsCapturingPayment] = useState(false);
  const [paypalError, setPaypalError] = useState("");
  const [liveClock, setLiveClock] = useState(() => new Date());
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [activeTheme, setActiveTheme] = useState(null);
  const [shareBaseUrl, setShareBaseUrl] = useState("https://aheadterra.com");
  const [shouldAutoScrollResults, setShouldAutoScrollResults] = useState(false);
  const [isCompactLayout, setIsCompactLayout] = useState(false);

  const paypalContainerRef = useRef(null);
  const unlockSectionRef = useRef(null);
  const sessionTokenInputRef = useRef(null);
  const resultsSectionRef = useRef(null);

  const drawCards = useCallback(
    async (key, overrideSessionToken, options = {}) => {
      const spread = key === "full" ? "full" : "quick";
      const effectiveToken = overrideSessionToken ?? sessionToken;
      const sanitizedToken = (effectiveToken || "").trim();
      const themeKey = typeof options.themeKey === "string" ? options.themeKey : null;
      if (spread === "full" && !sanitizedToken) {
        setErrorMessage("Enter your paid session code to unlock the full ten-card spread.");
        setStatusMessage("");
        if (typeof window !== "undefined") {
          unlockSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          window.setTimeout(() => {
            const input = sessionTokenInputRef.current;
            if (!input || typeof input.focus !== "function") return;
            try {
              input.focus({ preventScroll: true });
            } catch (_error) {
              input.focus();
            }
          }, 220);
        }
        return;
      }

      setSpreadKey(spread);
      setShuffling(true);
      setErrorMessage("");
      setStatusMessage("");
      if (spread === "quick") {
        setActiveTheme(themeKey ? TAROT_THEME_LOOKUP[themeKey] || null : null);
        setShouldAutoScrollResults(true);
      } else {
        setActiveTheme(null);
        setShouldAutoScrollResults(false);
      }

      try {
        const url = new URL(`${API}/api/tarot/draw`);
        url.searchParams.set("spread", spread);
        const headers = {};
        if (spread === "full") {
          url.searchParams.set("sessionId", sanitizedToken);
          headers["x-tarot-session"] = sanitizedToken;
        }
        if (spread === "quick" && themeKey) {
          url.searchParams.set("theme", themeKey);
        }

        const response = await fetch(url.toString(), { headers });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          setCards([]);
          if (spread === "quick") {
            setActiveTheme(null);
          }
          setErrorMessage(payload?.message || "Unable to reach the tarot deck. Please try again soon.");
          setShouldAutoScrollResults(false);
          return;
        }

        const nextCards = Array.isArray(payload.cards) ? payload.cards : [];
        setCards(nextCards);
        if (spread === "quick") {
          const payloadThemeKey = typeof payload.themeKey === "string" ? payload.themeKey : null;
          const resolvedTheme = payloadThemeKey
            ? TAROT_THEME_LOOKUP[payloadThemeKey] || null
            : themeKey
              ? TAROT_THEME_LOOKUP[themeKey] || null
              : null;
          setActiveTheme(resolvedTheme);
        }
        setStatusMessage(
          spread === "full"
            ? "Full spread delivered—capture your insights while the story is fresh."
            : "Single-card insight ready."
        );
      } catch (err) {
        console.error("Tarot draw failed", err);
        setCards([]);
        if (spread === "quick") {
          setActiveTheme(null);
        }
        setErrorMessage("Deck is offline right now. Retry in a moment.");
        setShouldAutoScrollResults(false);
      } finally {
        setShuffling(false);
      }
    },
    [sessionToken]
  );

  const resetSpread = useCallback(() => {
    setCards([]);
    setSpreadKey(null);
    setShuffling(false);
    setStatusMessage("");
    setErrorMessage("");
    setActiveTheme(null);
  }, []);

  useEffect(() => {
    if (!shouldAutoScrollResults || shuffling || cards.length === 0) {
      return;
    }
    const target = resultsSectionRef.current;
    if (target) {
      window.requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    setShouldAutoScrollResults(false);
  }, [cards, shuffling, shouldAutoScrollResults]);

  useEffect(() => {
    if (!PAYPAL_CLIENT_ID) {
      setPaypalError("PayPal checkout is not configured. Contact support to purchase the full spread.");
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.location?.origin) {
      return;
    }
    setShareBaseUrl(window.location.origin || "https://aheadterra.com");
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }
    const updateClock = () => setLiveClock(new Date());
    let timeoutId = null;
    const scheduleNext = () => {
      const now = Date.now();
      const delay = 60000 - (now % 60000);
      timeoutId = window.setTimeout(() => {
        updateClock();
        scheduleNext();
      }, delay);
    };
    updateClock();
    scheduleNext();
    return () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
    };
  }, []);

  const openQuickThemePicker = useCallback(() => {
    setShowThemePicker(true);
    setStatusMessage("");
    setErrorMessage("");
  }, []);

  const handleThemeSelect = useCallback(
    (theme) => {
      setShowThemePicker(false);
      if (!theme) {
        return;
      }
      setErrorMessage("");
      setActiveTheme(theme);
      drawCards("quick", undefined, { themeKey: theme.key });
    },
    [drawCards]
  );

  const handleThemePickerClose = useCallback(() => {
    setShowThemePicker(false);
  }, []);

  const handleRepeatCurrentSpread = useCallback(() => {
    if (spreadKey === "full") {
      drawCards("full");
      return;
    }
    if (activeTheme?.key) {
      drawCards("quick", undefined, { themeKey: activeTheme.key });
      return;
    }
    drawCards("quick");
  }, [activeTheme, drawCards, spreadKey]);

  useEffect(() => {
    if (!PAYPAL_SDK_URL || typeof window === "undefined") return;
    const scriptId = "aheadterra-tarot-paypal-sdk";
    if (document.getElementById(scriptId)) {
      setPaypalReady(true);
      return;
    }

    setIsInitializingPayPal(true);
    const script = document.createElement("script");
    script.id = scriptId;
    script.src = PAYPAL_SDK_URL + (PAYPAL_MODE === "sandbox" ? "&debug=true" : "");
    script.async = true;
    script.onload = () => {
      setPaypalReady(true);
      setIsInitializingPayPal(false);
    };
    script.onerror = () => {
      setIsInitializingPayPal(false);
      setPaypalError("Failed to load PayPal SDK. Please refresh and try again.");
    };
    document.body.appendChild(script);

    return () => {
      script.onload = null;
      script.onerror = null;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateLayout = () => {
      setIsCompactLayout(window.innerWidth <= 820);
    };
    updateLayout();
    window.addEventListener("resize", updateLayout);
    return () => window.removeEventListener("resize", updateLayout);
  }, []);

  const createTarotPayPalOrder = useCallback(async () => {
    const email = customerEmail.trim();
    if (!EMAIL_REGEX.test(email)) {
      throw new Error("Add a valid email before purchasing the full spread.");
    }

    const payload = {
      amount: TAROT_FULL_PRICE,
      currency: PAYPAL_CURRENCY,
      intent: "CAPTURE",
      description: "AheadTerra 10-Card Tarot Spread",
      metadata: { product: "tarot-full" },
    };

    if (typeof window !== "undefined") {
      payload.returnUrl = window.location.href;
      payload.cancelUrl = window.location.href;
    }

    const response = await fetch(`${API}/api/paypal/order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const raw = await response.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch (err) {
      console.error("Create PayPal order JSON parse failed:", { error: err, raw });
    }

    if (!response.ok || !data?.id) {
      console.error("Create PayPal order failed:", { status: response.status, body: raw });
      throw new Error(data?.error || `Unable to create a PayPal order right now (HTTP ${response.status}).`);
    }

    return data.id;
  }, [customerEmail]);

  const captureTarotPayPalOrder = useCallback(
    async (orderId) => {
      const email = customerEmail.trim();
      const response = await fetch(`${API}/api/paypal/order/${orderId}/capture`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spreadType: "tarot-full",
          customerEmail: email || undefined,
          metadata: { product: "tarot-full" },
        }),
      });

      const raw = await response.text();
      let data = null;
      try {
        data = JSON.parse(raw);
      } catch (err) {
        console.error("Capture PayPal order JSON parse failed:", { error: err, raw });
      }

      if (!response.ok || !data) {
        console.error("Capture PayPal order failed:", { status: response.status, body: raw });
        throw new Error(data?.error || `Unable to capture the PayPal order right now (HTTP ${response.status}).`);
      }

      return data;
    },
    [customerEmail]
  );

  useEffect(() => {
    if (!paypalReady || !paypalContainerRef.current) return;
    const paypal = window.paypal;
    if (!paypal?.Buttons) {
      setPaypalError("PayPal SDK did not load correctly. Please refresh and try again.");
      return;
    }

    setPaypalError("");
    paypalContainerRef.current.innerHTML = "";

    const buttons = paypal
      .Buttons({
        style: {
          layout: "vertical",
          color: "gold",
          shape: "rect",
          label: "paypal",
        },
        createOrder: () =>
          createTarotPayPalOrder().catch((error) => {
            console.error("PayPal createOrder error:", error);
            setPaypalError(error.message || "Unable to create a PayPal order. Please try again.");
            throw error;
          }),
        onApprove: async (data) => {
          setPaypalError("");
          setIsCapturingPayment(true);
          try {
            const capture = await captureTarotPayPalOrder(data.orderID);
            const sessionId = capture?.tarotSessionId;
            if (!sessionId) {
              setErrorMessage("Payment captured, but session creation failed. Please contact support.");
              return;
            }
            setSessionToken(sessionId);
            setStatusMessage("Payment confirmed! Full spread unlocked automatically.");
            setErrorMessage("");
            await drawCards("full", sessionId);
          } catch (error) {
            console.error("PayPal approval error:", error);
            setErrorMessage(error.message || "PayPal approval failed. Please try again.");
          } finally {
            setIsCapturingPayment(false);
          }
        },
        onCancel: () => {
          setStatusMessage("PayPal checkout cancelled. You can retry anytime.");
        },
        onError: (err) => {
          console.error("PayPal button error:", err);
          setPaypalError("PayPal experienced an error. Please refresh and try again.");
        },
      })
      .render(paypalContainerRef.current);

    return () => {
      if (typeof buttons?.close === "function") {
        buttons.close();
      }
    };
  }, [paypalReady, createTarotPayPalOrder, captureTarotPayPalOrder, drawCards]);

  const isDefaultSpread = !spreadKey;
  const spreadTitle = spreadKey ? spreadCopy[spreadKey]?.title || "Your Digital Deck" : null;
  const spreadDescription = spreadKey ? spreadCopy[spreadKey]?.description || "" : "Choose a spread to pull a card from the live deck.";
  const liveTimestampLabel = useMemo(() => formatGmtTimestamp(liveClock.toISOString()), [liveClock]);
  const liveNumerology = useMemo(() => calculateLiveNumerology(liveClock), [liveClock]);
  const themeLabelFromCards = useMemo(() => {
    if (!cards.length) return null;
    const firstTheme = cards[0]?.theme;
    return firstTheme || null;
  }, [cards]);
  const displayedThemeLabel = activeTheme?.label || themeLabelFromCards;
  const { shareChoices, shareImages } = useMemo(() => {
    if (!cards.length) return { shareChoices: [], shareImages: {} };
    const images = {};
    const choices = [];
    const origin = (() => {
      if (!shareBaseUrl) return "https://aheadterra.com";
      try {
        return new URL(shareBaseUrl).origin;
      } catch (_error) {
        return shareBaseUrl;
      }
    })();
    const ensureAbsoluteUrl = (src) => {
      if (!src) return null;
      if (/^https?:\/\//i.test(src)) return src;
      return `${origin}${src.startsWith("/") ? "" : "/"}${src}`;
    };
    const normalizedOrigin = origin.replace(/\/$/, "");
    const proxyBase = `${normalizedOrigin}/tarot/share/image`;
    const normalizeWikimediaOriginal = (src) => {
      if (!src) return src;
      try {
        const parsed = new URL(src);
        if (parsed.host.toLowerCase() !== "upload.wikimedia.org") {
          return src;
        }
        const segments = parsed.pathname.split("/");
        const thumbIndex = segments.indexOf("thumb");
        if (thumbIndex === -1) {
          return src;
        }
        if (segments.length <= thumbIndex + 3) {
          return src;
        }
        const hashA = segments[thumbIndex + 1];
        const hashB = segments[thumbIndex + 2];
        const originalFile = segments[thumbIndex + 3];
        if (!hashA || !hashB || !originalFile) {
          return src;
        }
        const baseSegments = segments.slice(0, thumbIndex);
        const rebuilt = [...baseSegments, hashA, hashB, originalFile]
          .filter(Boolean)
          .join("/");
        parsed.pathname = rebuilt.startsWith("/") ? rebuilt : `/${rebuilt}`;
        parsed.search = "";
        parsed.hash = "";
        return parsed.toString();
      } catch (_error) {
        return src;
      }
    };
    cards.forEach((card, index) => {
      const key = `card-${index + 1}`;
      const postureLabel = card.posture ? `${card.posture.charAt(0).toUpperCase()}${card.posture.slice(1)}` : "";
      const numerologyLabel = card.numerology?.number ? `Numerology #${card.numerology.number}` : null;
      const themeLabel = card.theme || activeTheme?.label || null;
      const titleParts = [card.name, postureLabel, themeLabel, numerologyLabel].filter(Boolean);
      const title = titleParts.join(" · ") || card.name || "AheadTerra Tarot";
      const label = card.name ? `Card ${index + 1}: ${card.name}` : `Card ${index + 1}`;
      const absoluteImage = normalizeWikimediaOriginal(ensureAbsoluteUrl(card.imageUrl)) || buildShareFallbackImage(card, index);
      const interpretationPreview = (card.interpretation || "").replace(/\s+/g, " ").trim();
      const description = interpretationPreview.length > 160 ? `${interpretationPreview.slice(0, 157)}...` : interpretationPreview;
      const stamp = card.numerology?.timestamp || new Date().toISOString();
      const shareImageParam = (() => {
        if (!absoluteImage) return absoluteImage;
        if (absoluteImage.startsWith(proxyBase)) return absoluteImage;
        try {
          const imageUrl = new URL(absoluteImage);
          if (imageUrl.origin === normalizedOrigin) {
            return absoluteImage;
          }
        } catch (_error) {
          return absoluteImage;
        }
        return `${proxyBase}?src=${encodeURIComponent(absoluteImage)}`;
      })();
      const sharePayload = {
        t: title,
        d: description,
        i: shareImageParam,
        m: themeLabel || "",
        p: card.posture || "",
        c: card.slug || key,
        s: spreadKey || "quick",
        k: stamp,
      };
      const encodedPayload = encodeSharePayload(sharePayload);
      const cacheKey = buildCacheBuster(stamp);
      let shareUrl;
      if (encodedPayload) {
        shareUrl = `${origin}/tarot/share?p=${encodedPayload}${cacheKey ? `&b=${cacheKey}` : ""}`;
      } else {
        const fallbackParams = new URLSearchParams();
        Object.entries({
          title,
          description,
          image: shareImageParam,
          theme: themeLabel || "",
          posture: card.posture || "",
          card: card.slug || key,
          spread: spreadKey || "quick",
          stamp,
        }).forEach(([paramKey, paramValue]) => {
          if (typeof paramValue === "string" && paramValue) {
            fallbackParams.set(paramKey, paramValue);
          }
        });
        shareUrl = `${origin}/tarot/share?${fallbackParams.toString()}`;
      }
      const shareCopyParts = [
        title,
        description ? `Insight: ${description}` : null,
        `Explore the full reading: ${shareUrl}`,
      ].filter(Boolean);
      const shareCopy = shareCopyParts.join("\n\n");
      images[key] = {
        image: absoluteImage,
        label,
        title,
        url: shareUrl,
        copy: shareCopy,
      };
      choices.push(key);
    });
    return { shareChoices: choices, shareImages: images };
  }, [cards, activeTheme, shareBaseUrl, spreadKey]);

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "24px clamp(10px, 3vw, 56px) 70px",
        background: "radial-gradient(circle at top, #eef2ff 0%, #f8fafc 45%, #ffffff 100%)",
      }}
    >
      <div style={{ width: "100%", maxWidth: "min(1240px, 98vw)", margin: "0 auto" }}>
        <header style={{ marginBottom: 16 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              marginBottom: 8,
            }}
          >
            <h1
              style={{
                fontSize: "2.2rem",
                fontWeight: 700,
                color: "#111827",
                letterSpacing: "0.025em",
                margin: 0,
              }}
            >
              🔮 Pick a Card Tarot
            </h1>
            <UniversalShareBar shareChoices={shareChoices} shareImages={shareImages} shareBaseUrl={shareBaseUrl} />
          </div>
          <p
            style={{
              maxWidth: "min(880px, 95vw)",
              margin: "0",
              color: "#374151",
              lineHeight: 1.5,
              fontSize: "0.9rem",
            }}
          >
            Grab this for a rapid digital draw, then expand into a full spread whenever you need extra insight. Shuffle anytime, jot reflections, and revisit when you want a second read on the day.
          </p>
          <p
            style={{
              maxWidth: "min(880px, 95vw)",
              margin: "6px 0 0",
              color: "#4338ca",
              lineHeight: 1.5,
              fontSize: "0.88rem",
            }}
          >
            Lanza una tirada digital al instante y amplíala a un despliegue completo cuando busques más claridad. Baraja cuando quieras, anota tus intuiciones y vuelve cuando necesites una segunda lectura del día.
          </p>
          <p
            style={{
              maxWidth: "min(880px, 95vw)",
              margin: "4px 0 0",
              color: "#6b21a8",
              lineHeight: 1.5,
              fontSize: "0.88rem",
            }}
          >
            झटपट डिजिटल ड्रॉ लें और जब अधिक गहराई चाहिए तो इसे पूर्ण स्प्रेड में बढ़ाएँ। जब भी मन हो शफ़ल करें, नोट्स लिखें और दिन की दूसरी समझ के लिए फिर लौटें।
          </p>
        </header>

        <section
          style={{
            background: "rgba(255,255,255,0.82)",
            borderRadius: 20,
            padding: "20px clamp(14px, 2vw, 28px)",
            boxShadow: "0 18px 48px rgba(99, 102, 241, 0.1)",
            border: "1px solid rgba(129, 140, 248, 0.14)",
            backdropFilter: "blur(6px)",
            maxWidth: "min(1180px, 98vw)",
            margin: "0 auto",
          }}
        >
          <div
            style={{
              marginBottom: 12,
              padding: "14px 18px",
              background: "linear-gradient(135deg, rgba(59,130,246,0.08), rgba(79,70,229,0.1))",
              borderRadius: 16,
              border: "1px solid rgba(129, 140, 248, 0.2)",
              boxShadow: "0 10px 32px rgba(99, 102, 241, 0.11)",
              textAlign: "center",
            }}
          >
            <p
              style={{
                margin: spreadTitle ? "0 0 4px" : "0 0 6px",
                color: "#312e81",
                fontSize: "0.76rem",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                fontWeight: 700,
              }}
            >
              {isDefaultSpread ? "Your digital deck hub" : `Spread in focus · ${spreadTitle}`}
            </p>
            <p style={{ color: "#1f2937", fontSize: "0.9rem", lineHeight: 1.45, marginBottom: statusMessage || errorMessage ? 8 : 0 }}>
              {spreadDescription}
            </p>
            {statusMessage && !errorMessage && (
              <p style={{ color: "#047857", fontSize: "0.86rem", fontWeight: 600, margin: 0 }}>{statusMessage}</p>
            )}
            {errorMessage && (
              <p style={{ color: "#b91c1c", fontSize: "0.86rem", fontWeight: 600, margin: 0 }}>{errorMessage}</p>
            )}
            {displayedThemeLabel && (
              <p style={{ color: "#4338ca", fontSize: "0.84rem", fontWeight: 600, margin: 10 }}>
                Focus: {displayedThemeLabel}
              </p>
            )}
            {liveTimestampLabel && (
              <p
                style={{
                  color: "#312e81",
                  fontSize: "0.82rem",
                  lineHeight: 1.45,
                  margin: 12,
                  marginTop: statusMessage || errorMessage ? 10 : 12,
                }}
              >
                <span>Live GMT {liveTimestampLabel}</span>
                {liveNumerology && (
                  <>
                    <span style={{ margin: "0 6px" }}>·</span>
                    <span>
                      Numerology #{liveNumerology.number}
                      {liveNumerology.lens ? ` (${liveNumerology.lens})` : ""}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 12 }}>
            <button
              type="button"
              onClick={openQuickThemePicker}
              disabled={shuffling}
              style={buttonStyle(spreadKey === "quick")}
            >
              {shuffling && spreadKey === "quick" ? "Shuffling…" : "Quick Draw"}
              <span style={buttonSubtext}>One card reset</span>
            </button>
            <button type="button" onClick={() => drawCards("full")} disabled={shuffling} style={buttonStyle(spreadKey === "full")}>
              {shuffling && spreadKey === "full" ? "Unlocking…" : "Full Spread (Paid)"}
              <span style={buttonSubtext}>Ten-card story</span>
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

          <div
            ref={resultsSectionRef}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: 24,
              transition: "opacity 0.25s ease",
              opacity: shuffling ? 0.45 : 1,
            }}
          >
            {cards.length === 0 && (
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(99,102,241,0.09), rgba(59,130,246,0.07))",
                  borderRadius: 16,
                  padding: "22px 18px",
                  border: "1px dashed rgba(79, 70, 229, 0.35)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  color: "#4338ca",
                  minHeight: 170,
                }}
              >
                <span style={{ fontSize: "1.6rem", marginBottom: 8 }}>✨</span>
                <p style={{ fontWeight: 600, fontSize: "1rem", margin: 0 }}>Your table is clear.</p>
                <p style={{ fontSize: "0.86rem", marginTop: 6 }}>Tap a spread above to shuffle the deck and pull a headline card.</p>
              </div>
            )}
            {cards.map((card, index) => {
              const timestampLabel = formatGmtTimestamp(card.numerology?.timestamp);
              return (
                <article
                  key={`${card.id ?? card.slug ?? index}-${card.posture}-${index}`}
                  style={{
                    background: "#ffffff",
                    borderRadius: 22,
                    padding: "30px 27px",
                    boxShadow: "0 22px 46px rgba(30, 64, 175, 0.14)",
                    border: "1px solid rgba(191, 219, 254, 0.46)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 24,
                  }}
                >
                  <div
                    style={
                      isCompactLayout
                        ? {
                            display: "block",
                            position: "relative",
                            minHeight: 0,
                          }
                        : {
                            display: "grid",
                            gridTemplateColumns: "minmax(140px, 0.32fr) minmax(0, 0.68fr)",
                            gap: 20,
                            alignItems: "stretch",
                          }
                    }
                  >
                    {card.imageUrl ? (
                      <div
                        style={
                          isCompactLayout
                            ? {
                                float: "left",
                                width: "min(46%, 180px)",
                                marginRight: 14,
                                marginBottom: 10,
                                display: "flex",
                                justifyContent: "center",
                              }
                            : {
                                width: "100%",
                                maxWidth: 165,
                                minWidth: 108,
                                display: "flex",
                                justifyContent: "center",
                              }
                        }
                      >
                        <div
                          style={{
                            width: "100%",
                            aspectRatio: "3 / 5",
                            borderRadius: 16,
                            overflow: "hidden",
                            boxShadow: "0 10px 28px rgba(0,0,0,0.18)",
                            background: "#f9fafb",
                          }}
                        >
                          <img
                            src={card.imageUrl}
                            alt={card.name}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              display: "block",
                              transform: card.posture === "reversed" ? "rotate(180deg)" : "none",
                              transition: "transform 0.25s ease",
                            }}
                            loading="lazy"
                          />
                        </div>
                      </div>
                    ) : (
                      <div
                        style={
                          isCompactLayout
                            ? {
                                float: "left",
                                width: "min(46%, 180px)",
                                marginRight: 14,
                                marginBottom: 10,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: "#f9fafb",
                                borderRadius: 16,
                                border: "1px solid rgba(209,213,219,0.6)",
                                height: 220,
                              }
                            : {
                                width: "100%",
                                maxWidth: 165,
                                minWidth: 108,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: "#f9fafb",
                                borderRadius: 16,
                                border: "1px solid rgba(209,213,219,0.6)",
                                height: 210,
                              }
                        }
                      >
                        <span aria-hidden="true" style={{ fontSize: "2rem" }}>{getCardEmoji(card)}</span>
                      </div>
                    )}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                        textAlign: "left",
                        ...(isCompactLayout
                          ? {
                              overflow: "hidden",
                              display: "block",
                            }
                          : {}),
                      }}
                    >
                      <span style={{ color: "#6b7280", fontSize: "0.76rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                        Card {index + 1}
                      </span>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        <h3 style={{ fontSize: "1.5rem", margin: 0, color: "#1f2937" }}>{card.name}</h3>
                        {timestampLabel && (
                          <span style={{ color: "#6b7280", fontSize: "0.84rem" }}>{timestampLabel}</span>
                        )}
                        {card.numerology?.number && (
                          <span style={{ color: "#4338ca", fontSize: "0.82rem" }}>
                            Numerology #{card.numerology.number}
                            {card.numerology.lens ? ` · ${card.numerology.lens}` : ""}
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 10,
                          justifyContent: "flex-start",
                        }}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "8px 14px",
                            borderRadius: 999,
                            fontSize: "0.84rem",
                            letterSpacing: "0.12em",
                            textTransform: "uppercase",
                            background: "#ede9fe",
                            color: "#4c1d95",
                          }}
                        >
                          {card.arcana === "minor" ? "Minor Arcana" : "Major Arcana"}
                        </span>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "9px 15px",
                            borderRadius: 999,
                            fontSize: "0.88rem",
                            letterSpacing: "0.12em",
                            textTransform: "uppercase",
                            background: card.posture === "upright" ? "#dcfce7" : "#fee2e2",
                            color: card.posture === "upright" ? "#15803d" : "#b91c1c",
                          }}
                        >
                          {card.posture}
                        </span>
                        {card.theme && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "9px 15px",
                              borderRadius: 999,
                              fontSize: "0.88rem",
                              letterSpacing: "0.1em",
                              textTransform: "uppercase",
                              background: "#e0f2fe",
                              color: "#0369a1",
                            }}
                          >
                            {card.theme}
                          </span>
                        )}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        <p style={{ color: "#111827", fontSize: "1rem", lineHeight: 1.65, margin: 0 }}>{card.interpretation}</p>
                        {card.interpretationTranslations?.es && (
                          <p style={{ color: "#312e81", fontSize: "0.92rem", lineHeight: 1.55, margin: 0 }}>
                            <span style={{ fontWeight: 600, marginRight: 6 }}>ES</span>
                            {card.interpretationTranslations.es}
                          </p>
                        )}
                        {card.interpretationTranslations?.hi && (
                          <p style={{ color: "#1f2937", fontSize: "0.92rem", lineHeight: 1.55, margin: 0 }}>
                            <span style={{ fontWeight: 600, marginRight: 6 }}>HI</span>
                            {card.interpretationTranslations.hi}
                          </p>
                        )}
                      </div>
                    </div>
                    {isCompactLayout && <div style={{ clear: "both" }} />}
                  </div>
                  <div>
                    <p style={{ color: "#6b7280", fontSize: "0.86rem", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 12 }}>
                      Keywords
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {(card.keywords || []).map((keyword) => (
                        <span
                          key={keyword}
                          style={{
                            padding: "8px 12px",
                            borderRadius: 12,
                            background: "#eff6ff",
                            color: "#1d4ed8",
                            fontSize: "0.82rem",
                          }}
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <KeywordsHighlight cards={cards} />

          {(cards.length > 0 || shuffling) && (
            <div
              style={{
                margin: "24px auto 12px",
                padding: "18px clamp(14px, 3vw, 26px)",
                borderRadius: 20,
                background: "rgba(248,250,252,0.96)",
                border: "1px solid rgba(148, 163, 184, 0.4)",
                boxShadow: "0 20px 44px rgba(30, 41, 59, 0.16)",
                display: "flex",
                flexWrap: "wrap",
                gap: 12,
                justifyContent: "center",
                alignItems: "stretch",
                maxWidth: "min(880px, 96vw)",
              }}
            >
              <button
                type="button"
                onClick={openQuickThemePicker}
                disabled={shuffling}
                style={{
                  ...buttonStyle(spreadKey === "quick"),
                  flex: "1 1 180px",
                  minWidth: 0,
                }}
              >
                Quick Draw
                <span style={buttonSubtext}>Pick focus theme</span>
              </button>
              <button
                type="button"
                onClick={() => drawCards("full")}
                disabled={shuffling}
                style={{
                  ...buttonStyle(spreadKey === "full"),
                  flex: "1 1 180px",
                  minWidth: 0,
                }}
              >
                Full Spread (Paid)
                <span style={buttonSubtext}>Ten-card story</span>
              </button>
              <button
                type="button"
                onClick={resetSpread}
                disabled={shuffling || cards.length === 0}
                style={{
                  ...buttonStyle(false),
                  flex: "1 1 180px",
                  minWidth: 0,
                  background: "#f8fafc",
                  border: "1px solid rgba(148, 163, 184, 0.55)",
                  color: "#1e293b",
                  boxShadow: "0 12px 28px rgba(148, 163, 184, 0.18)",
                }}
              >
                One card reset
                <span style={buttonSubtext}>Clear the table</span>
              </button>
              <button
                type="button"
                onClick={handleRepeatCurrentSpread}
                disabled={shuffling || cards.length === 0}
                style={{
                  ...buttonStyle(false),
                  flex: "1 1 180px",
                  minWidth: 0,
                  background: "linear-gradient(135deg, rgba(79,70,229,0.12), rgba(59,130,246,0.18))",
                  border: "1px solid rgba(79, 70, 229, 0.28)",
                  color: "#312e81",
                  boxShadow: "0 14px 32px rgba(79, 70, 229, 0.18)",
                }}
              >
                One more time
                <span style={buttonSubtext}>
                  {spreadKey === "full" ? "Repeat full spread" : "Reshuffle quick draw"}
                </span>
              </button>
            </div>
          )}

          <div style={{ margin: "20px auto 22px", maxWidth: "min(1100px, 96vw)" }} ref={unlockSectionRef}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: 16,
                alignItems: "stretch",
              }}
            >
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(79,70,229,0.095), rgba(129,140,248,0.15))",
                  borderRadius: 14,
                  padding: "16px 18px",
                  border: "1px solid rgba(129, 140, 248, 0.3)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <p style={{ margin: "0 0 8px", color: "#312e81", fontWeight: 700, letterSpacing: "0.08em" }}>
                    Quick Draw stays free
                  </p>
                  <p style={{ margin: 0, color: "#3730a3", fontSize: "0.88rem", lineHeight: 1.45 }}>
                    Tap <strong>Quick Draw</strong> anytime for an instant headline card. No account needed—just shuffle and go when you want a rapid reset.
                  </p>
                </div>
                <p style={{ margin: "12px 0 0", color: "#4338ca", fontSize: "0.86rem", lineHeight: 1.45 }}>
                  Want deeper context? Unlock the paid spread beside this card and your ten-card story pulls itself in seconds.
                </p>
              </div>

              <div
                style={{
                  background: "#f5f3ff",
                  borderRadius: 14,
                  padding: "16px 18px",
                  border: "1px solid rgba(99, 102, 241, 0.3)",
                }}
              >
                <p style={{ margin: "0 0 10px", color: "#4338ca", fontWeight: 600, letterSpacing: "0.08em" }}>
                  Unlock the full ten-card spread
                </p>
                <p style={{ margin: "0 0 10px", color: "#4c1d95", fontSize: "0.88rem", lineHeight: 1.45 }}>
                  One-card draws stay free. Purchase a single <strong>${TAROT_FULL_PRICE}</strong> session to unlock a ten-card story on this page. You will receive a confirmation email with your session code after checkout.
                </p>
                <label htmlFor="tarot-customer-email" style={{ display: "block", fontSize: "0.86rem", color: "#312e81", marginBottom: 6 }}>
                  Email for receipt & session code
                </label>
                <input
                  id="tarot-customer-email"
                  type="email"
                  value={customerEmail}
                  onChange={(event) => {
                    setCustomerEmail(event.target.value);
                    if (paypalError) setPaypalError("");
                  }}
                  placeholder="you@example.com"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid rgba(99, 102, 241, 0.46)",
                    fontFamily: "inherit",
                    fontSize: "0.92rem",
                    color: "#1f2937",
                    marginBottom: 10,
                  }}
                />
                <label htmlFor="tarot-session-token" style={{ display: "block", fontSize: "0.86rem", color: "#312e81", marginBottom: 6 }}>
                  Already have a code? Paste it here.
                </label>
                <input
                  id="tarot-session-token"
                  type="text"
                  value={sessionToken}
                  onChange={(event) => {
                    setSessionToken(event.target.value);
                    if (errorMessage) setErrorMessage("");
                  }}
                  placeholder="e.g., 65f1c4b2f019c2d41093a8e4"
                  ref={sessionTokenInputRef}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid rgba(99, 102, 241, 0.46)",
                    fontFamily: "inherit",
                    fontSize: "0.92rem",
                    color: "#1f2937",
                    marginBottom: 14,
                  }}
                />
                <div
                  style={{
                    padding: "12px",
                    borderRadius: 12,
                    background: "rgba(255,255,255,0.88)",
                    border: "1px solid rgba(99, 102, 241, 0.25)",
                  }}
                >
                  <p style={{ margin: "0 0 8px", color: "#4338ca", fontSize: "0.84rem", lineHeight: 1.4 }}>
                    Need a code? Complete checkout with PayPal below. The button loads live pricing using your AheadTerra PayPal account.
                  </p>
                  {isInitializingPayPal && <p style={{ margin: "0 0 12px", color: "#4c1d95", fontWeight: 600 }}>Loading PayPal…</p>}
                  <div ref={paypalContainerRef} style={{ minHeight: 45 }} />
                  {isCapturingPayment && <p style={{ margin: "12px 0 0", color: "#047857", fontWeight: 600 }}>Finalizing your payment…</p>}
                  {paypalError && <p style={{ margin: "12px 0 0", color: "#b91c1c", fontWeight: 600 }}>{paypalError}</p>}
                </div>
              </div>
            </div>
          </div>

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
            <p style={{ color: "#4b5563", fontSize: "0.9rem", textAlign: "center", maxWidth: "min(840px, 94vw)" }}>
              Keep notes in your journal or share reflections inside AheadTerra's feedback space. This beta will evolve with custom spreads and card art—send ideas and I will weave them into the next release.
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
      {showThemePicker && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(17, 24, 39, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            zIndex: 50,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 520,
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#ffffff",
              borderRadius: 24,
              padding: "26px 28px 32px",
              boxShadow: "0 32px 80px rgba(30, 41, 59, 0.28)",
              border: "1px solid rgba(191, 219, 254, 0.5)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h2 style={{ margin: 0, fontSize: "1.35rem", color: "#111827" }}>Choose Your Focus</h2>
              <button
                type="button"
                onClick={handleThemePickerClose}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#6b7280",
                  fontSize: "1.1rem",
                  cursor: "pointer",
                }}
                aria-label="Close focus selector"
              >
                ✕
              </button>
            </div>
            <p style={{ margin: "0 0 18px", color: "#374151", lineHeight: 1.5 }}>
              Pick a theme to guide this quick draw. Your interpretation will emphasize the focus you select.
            </p>
            <div style={{ display: "grid", gap: 14 }}>
              {TAROT_THEME_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => handleThemeSelect(option)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: 6,
                    padding: "14px 16px",
                    borderRadius: 16,
                    border: "1px solid rgba(129, 140, 248, 0.35)",
                    background: "linear-gradient(135deg, rgba(129, 140, 248, 0.15), rgba(96, 165, 250, 0.18))",
                    color: "#1f2937",
                    cursor: "pointer",
                    transition: "transform 0.18s ease, box-shadow 0.18s ease",
                    textAlign: "left",
                  }}
                  onMouseEnter={(event) => {
                    event.currentTarget.style.transform = "translateY(-4px)";
                    event.currentTarget.style.boxShadow = "0 16px 32px rgba(59, 130, 246, 0.18)";
                  }}
                  onMouseLeave={(event) => {
                    event.currentTarget.style.transform = "translateY(0)";
                    event.currentTarget.style.boxShadow = "none";
                  }}
                >
                  <span style={{ fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", fontSize: "0.78rem", color: "#4338ca" }}>
                    {option.label}
                  </span>
                  <span style={{ fontSize: "0.9rem", lineHeight: 1.5 }}>{option.description}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleThemePickerClose}
              style={{
                marginTop: 22,
                width: "100%",
                padding: "12px 16px",
                borderRadius: 14,
                border: "1px solid rgba(148, 163, 184, 0.6)",
                background: "#f8fafc",
                color: "#475569",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function buttonStyle(isActive) {
  return {
    position: "relative",
    minWidth: 160,
    padding: "12px 16px",
    borderRadius: 14,
    border: `1px solid ${isActive ? "#4f46e5" : "#dbeafe"}`,
    background: isActive ? "linear-gradient(135deg, #4f46e5, #6366f1)" : "#ffffff",
    color: isActive ? "#ffffff" : "#1d4ed8",
    boxShadow: isActive ? "0 12px 26px rgba(79, 70, 229, 0.22)" : "0 8px 20px rgba(59, 130, 246, 0.1)",
    fontWeight: 600,
    letterSpacing: "0.045em",
    cursor: "pointer",
    transition: "transform 0.18s ease, box-shadow 0.18s ease",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 4,
  };
}

const buttonSubtext = {
  fontSize: "0.7rem",
  fontWeight: 500,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
};
