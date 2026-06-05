"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WHATSAPP_COUNTRIES } from "./whatsappCountries";

const DOB_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOB_DAYS = Array.from({ length: 31 }, (_, index) => String(index + 1).padStart(2, "0"));
const DOB_YEARS = Array.from({ length: 2100 - 1900 }, (_, index) => String(1900 + index));
const TOB_HOURS = Array.from({ length: 25 }, (_, index) => String(index).padStart(2, "0"));
const TOB_MINUTES = Array.from({ length: 61 }, (_, index) => String(index).padStart(2, "0"));
const COUNTDOWN_WINDOW_MS = 48 * 60 * 60 * 1000;
const DELIVERY_POLL_TIMEOUT_MS = 30 * 1000;
const DELIVERY_POLL_INTERVAL_MS = 1500;
const DELIVERY_BACKGROUND_TIMEOUT_MS = 35 * 1000;
const WHATSAPP_TEST_MODE = String(
  process.env.NEXT_PUBLIC_WHATSAPP_TEST_MODE || process.env.NEXT_PUBLIC_WHATSAPP_USE_TEST_NUMBER || ""
)
  .trim()
  .toLowerCase() === "true";
const DEFAULT_WHATSAPP_BASE_URL = WHATSAPP_TEST_MODE ? "https://wa.me/15556396676" : "https://wa.me/919336254564";
const STEP1_SESSION_KEY = "marriageStep1Form";
const STEP1_SUBMITTED_AT_KEY = "marriageStep1SubmittedAt";
const STEP2_SESSION_KEY = "marriageStep2Form";
const STEP_STAGE_KEY = "marriageStage";
const STEP3_PLAN_KEY = "marriageStep3Plan";
const STEP2_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const STEP2_DETAILS_ERROR_MESSAGE = "Please fill your email and WhatsApp.";
const DEFAULT_WHATSAPP_COUNTRY_CODE =
  WHATSAPP_COUNTRIES.find((country) => country.iso2 === "US")?.code || "+91";
const REPORT_PLANS = [
  {
    id: "quick-clarity",
    title: "Tarot-Focused Clarity Reading",
    amount: 21,
    summary: "Love, emotional clarity, quick yes/no",
  },
  {
    id: "marriage-blueprint",
    title: "KP Horary + Numerology Precision Reading",
    amount: 51,
    summary: "Career, money, decision-heavy phases",
  },
  {
    id: "complete-roadmap",
    title: "Vedic Astrology Deep Blueprint Reading",
    amount: 101,
    summary: "Life path, full direction, long-term planning",
  },
];

function getValidPlanId(value) {
  const normalized = String(value || "").trim().toLowerCase();
  return REPORT_PLANS.some((plan) => plan.id === normalized) ? normalized : REPORT_PLANS[0].id;
}

const ISO2_TO_ISO3_OVERRIDES = {
  US: "USA",
  IN: "IND",
  PK: "PAK",
  AU: "AUS",
};

const ISO2_TO_CURRENCY = {
  US: "USD",
  IN: "INR",
  GB: "GBP",
  AU: "AUD",
  CA: "CAD",
  NZ: "NZD",
  SG: "SGD",
  AE: "AED",
  QA: "QAR",
  SA: "SAR",
  PK: "PKR",
  EU: "EUR",
};

const USD_TO_CURRENCY_RATES = {
  USD: 1,
  INR: 95,
  GBP: 0.79,
  AUD: 1.52,
  CAD: 1.36,
  NZD: 1.64,
  SGD: 1.35,
  AED: 3.67,
  QAR: 3.64,
  SAR: 3.75,
  PKR: 278,
  EUR: 0.92,
};

const DEFAULT_BIRTH_PLACE_SUGGESTIONS = [
  "New York, New York, USA",
  "London, UK",
  "Dubai, UAE",
  "Mumbai, Maharashtra, India",
  "Delhi, India",
  "Amritsar, Punjab, India",
  "Chandigarh, India",
  "Toronto, Canada",
  "Sydney, Australia",
];

function getFormattedPlace(address = {}) {
  const city =
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.hamlet ||
    address.suburb ||
    "";
  const state = address.state || address.county || address.region || "";
  const country = address.country || "";

  const parts = [city, state, country].filter(Boolean);
  const uniqueParts = parts.filter((part, index) => parts.indexOf(part) === index);
  return uniqueParts.join(", ");
}

function countryCodeToFlag(iso2) {
  if (!iso2 || iso2.length !== 2) return "";
  return iso2
    .toUpperCase()
    .split("")
    .map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join("");
}

function countryIso2ToIso3(iso2) {
  const code = String(iso2 || "").toUpperCase();
  if (!code) return "";
  return ISO2_TO_ISO3_OVERRIDES[code] || code;
}

function toLocalPriceLabel(usdAmount, currencyCode) {
  const safeUsd = Number(usdAmount) || 0;
  const safeCurrency = String(currencyCode || "USD").toUpperCase();
  const rate = USD_TO_CURRENCY_RATES[safeCurrency] || 1;
  const converted = safeUsd * rate;

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: safeCurrency,
      maximumFractionDigits: 0,
    }).format(converted);
  } catch {
    return `${safeCurrency} ${Math.round(converted)}`;
  }
}

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";

function formatCountdown(remainingMs) {
  const safeMs = Math.max(0, remainingMs || 0);
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours <= 0) return `${minutes} minutes ${seconds} seconds left`;
  return `${hours} hrs ${minutes} minutes ${seconds} seconds left`;
}

function buildWhatsAppUrl(baseUrl, text) {
  let safeBase = String(baseUrl || "").trim();
  if (!safeBase) return "";

  if (/^(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(safeBase)) {
    safeBase = `https://${safeBase}`;
  }

  // Token-based links like wa.me/message/<token> should be used as-is.
  if (/wa\.me\/message\//i.test(safeBase)) {
    return safeBase;
  }

  try {
    const url = new URL(safeBase);

    if (url.protocol === "whatsapp:") {
      return safeBase;
    }

    url.searchParams.set("text", text);
    return url.toString();
  } catch {
    const encoded = encodeURIComponent(text);
    return safeBase.includes("?") ? `${safeBase}&text=${encoded}` : `${safeBase}?text=${encoded}`;
  }
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export default function MarriagePredictionProcessSection({ whatsappBaseUrl, contactEmail, initialSelectedPlanId }) {
  const resolvedWhatsappBaseUrl = String(
    whatsappBaseUrl || process.env.NEXT_PUBLIC_WHATSAPP_URL || DEFAULT_WHATSAPP_BASE_URL
  ).trim();
  const [step1, setStep1] = useState({
    fullName: "",
    dobDay: "",
    dobMonth: "",
    dobYear: "",
    tobHour: "",
    tobMinute: "",
    tobMode: "0-24",
    pob: "",
    question: "",
  });
  const [step2, setStep2] = useState({ email: "", whatsapp: "", whatsappCode: DEFAULT_WHATSAPP_COUNTRY_CODE });
  const [stage, setStage] = useState(1);
  const [error, setError] = useState("");
  const [step1Submitting, setStep1Submitting] = useState(false);
  const [step2Submitting, setStep2Submitting] = useState(false);
  const [step1DeliveryPending, setStep1DeliveryPending] = useState(false);
  const [placeSuggestions, setPlaceSuggestions] = useState(DEFAULT_BIRTH_PLACE_SUGGESTIONS);
  const [placeLoading, setPlaceLoading] = useState(false);
  const [step1Locked, setStep1Locked] = useState(false);
  const [submittedAtIso, setSubmittedAtIso] = useState("");
  const [remainingMs, setRemainingMs] = useState(0);
  const [whatsappCountryMenuOpen, setWhatsappCountryMenuOpen] = useState(false);
  const [whatsappCountrySearch, setWhatsappCountrySearch] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState(() => getValidPlanId(initialSelectedPlanId));
  const [preparingDotCount, setPreparingDotCount] = useState(1);
  const step1SectionRef = useRef(null);
  const step2SectionRef = useRef(null);
  const step3PlansRef = useRef(null);
  const step2EmailRef = useRef(null);
  const whatsappCountryMenuRef = useRef(null);
  const previousStageRef = useRef(1);
  const pendingDeliveryWamidRef = useRef("");

  const isStep1Locked = step1Locked && stage >= 2;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const savedStep1Raw = window.localStorage.getItem(STEP1_SESSION_KEY);
    const savedStep2Raw = window.localStorage.getItem(STEP2_SESSION_KEY);
    const savedSubmittedAt = window.localStorage.getItem(STEP1_SUBMITTED_AT_KEY);
    const savedStageRaw = window.localStorage.getItem(STEP_STAGE_KEY);
    const savedPlanId = window.localStorage.getItem(STEP3_PLAN_KEY);
    const urlParams = new URLSearchParams(window.location.search || "");
    const shouldOpenStage3FromQuery = urlParams.get("marriageStep") === "3";
    const packageFromQuery = String(urlParams.get("pkg") || "").trim().toLowerCase();

    if (savedStep1Raw) {
      try {
        const parsed = JSON.parse(savedStep1Raw);
        if (parsed && typeof parsed === "object") {
          setStep1((prev) => ({ ...prev, ...parsed }));
        }
      } catch (_error) {
        // Ignore invalid cached data
      }
    }

    if (savedStep2Raw) {
      try {
        const parsed = JSON.parse(savedStep2Raw);
        if (parsed && typeof parsed === "object") {
          setStep2((prev) => ({ ...prev, ...parsed }));
        }
      } catch (_error) {
        // Ignore invalid cached data
      }
    }

    if (savedPlanId) {
      setSelectedPlanId(getValidPlanId(savedPlanId));
    }

    if (packageFromQuery) {
      setSelectedPlanId(getValidPlanId(packageFromQuery));
    }

    if (!savedSubmittedAt) return;

    const submittedAtMs = Date.parse(savedSubmittedAt);
    const initialRemaining = COUNTDOWN_WINDOW_MS - (Date.now() - submittedAtMs);
    if (Number.isNaN(submittedAtMs) || initialRemaining <= 0) {
      window.localStorage.removeItem(STEP1_SUBMITTED_AT_KEY);
      window.localStorage.removeItem(STEP1_SESSION_KEY);
      return;
    }

    setSubmittedAtIso(savedSubmittedAt);
    setRemainingMs(initialRemaining);
    setStep1Locked(true);
    const savedStage = Number.parseInt(String(savedStageRaw || ""), 10);
    const nextStage = shouldOpenStage3FromQuery || savedStage >= 3 ? 3 : 2;
    setStage(nextStage);
  }, []);

  useEffect(() => {
    if (!submittedAtIso) return;

    const submittedAtMs = Date.parse(submittedAtIso);
    if (Number.isNaN(submittedAtMs)) return;

    const tick = () => {
      const nextRemaining = COUNTDOWN_WINDOW_MS - (Date.now() - submittedAtMs);
      setRemainingMs(Math.max(0, nextRemaining));
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [submittedAtIso]);

  useEffect(() => {
    if (!submittedAtIso || remainingMs > 0) return;

    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STEP1_SESSION_KEY);
      window.localStorage.removeItem(STEP1_SUBMITTED_AT_KEY);
      window.localStorage.removeItem(STEP2_SESSION_KEY);
      window.localStorage.removeItem(STEP_STAGE_KEY);
      window.localStorage.removeItem(STEP3_PLAN_KEY);
    }

    setSubmittedAtIso("");
    setStep1Locked(false);
    if (stage > 1) {
      setStage(1);
    }
  }, [remainingMs, stage, submittedAtIso]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!step1Locked && !step2.email && !step2.whatsapp) return;
    window.localStorage.setItem(STEP2_SESSION_KEY, JSON.stringify(step2));
  }, [step1Locked, step2]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (step1Locked && stage >= 2) {
      window.localStorage.setItem(STEP_STAGE_KEY, String(stage));
      return;
    }
    window.localStorage.removeItem(STEP_STAGE_KEY);
  }, [step1Locked, stage]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STEP3_PLAN_KEY, selectedPlanId);
  }, [selectedPlanId]);

  useEffect(() => {
    const previousStage = previousStageRef.current;
    previousStageRef.current = stage;

    if (previousStage === stage) return;

    if (stage >= 2 && step2SectionRef.current) {
      step2SectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      step2SectionRef.current.focus({ preventScroll: true });
      return;
    }

    if (stage === 1 && step1SectionRef.current) {
      step1SectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      step1SectionRef.current.focus({ preventScroll: true });
    }
  }, [stage]);

  useEffect(() => {
    if (stage < 3 || !step3PlansRef.current) return;
    const selectedPlanButton = step3PlansRef.current.querySelector(`[data-plan-id="${selectedPlanId}"]`);
    if (!selectedPlanButton) return;
    selectedPlanButton.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [stage, selectedPlanId]);

  useEffect(() => {
    if (!whatsappCountryMenuOpen) return;

    const handlePointerDown = (event) => {
      if (!whatsappCountryMenuRef.current) return;
      if (!whatsappCountryMenuRef.current.contains(event.target)) {
        setWhatsappCountryMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setWhatsappCountryMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [whatsappCountryMenuOpen]);

  useEffect(() => {
    if (stage < 3) return;
    const timer = setInterval(() => {
      setPreparingDotCount((prev) => (prev >= 3 ? 1 : prev + 1));
    }, 450);
    return () => clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    const query = step1.pob.trim();
    if (query.length < 2) {
      setPlaceSuggestions(DEFAULT_BIRTH_PLACE_SUGGESTIONS);
      setPlaceLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setPlaceLoading(true);
      try {
        const url = new URL("https://nominatim.openstreetmap.org/search");
        url.searchParams.set("q", query);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("addressdetails", "1");
        url.searchParams.set("limit", "10");

        const response = await fetch(url.toString(), {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });

        if (!response.ok) {
          throw new Error("Place lookup failed");
        }

        const data = await response.json();
        const formatted = (Array.isArray(data) ? data : [])
          .map((item) => getFormattedPlace(item?.address || {}))
          .filter(Boolean);

        const unique = [...new Set(formatted)].slice(0, 12);
        setPlaceSuggestions(unique.length ? unique : [query, ...DEFAULT_BIRTH_PLACE_SUGGESTIONS].slice(0, 12));
      } catch (_error) {
        if (!controller.signal.aborted) {
          setPlaceSuggestions(DEFAULT_BIRTH_PLACE_SUGGESTIONS);
        }
      } finally {
        if (!controller.signal.aborted) {
          setPlaceLoading(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [step1.pob]);

  const dobText = useMemo(() => {
    const day = step1.dobDay.trim();
    const month = step1.dobMonth.trim();
    const year = step1.dobYear.trim();
    if (!day || !month || !year) return "";
    return `${day.padStart(2, "0")} ${month} ${year}`;
  }, [step1.dobDay, step1.dobMonth, step1.dobYear]);

  const timeOfBirthText = useMemo(() => {
    const hour = step1.tobHour.trim();
    const minute = step1.tobMinute.trim();
    if (!hour || !minute) return "";
    const time = `${hour}:${minute}`;
    if (step1.tobMode === "0-24") return `${time} (24-hour)`;
    return `${time} ${step1.tobMode}`;
  }, [step1.tobHour, step1.tobMinute, step1.tobMode]);

  const step1Summary = useMemo(
    () =>
      [
        "Marriage Step 1 Details",
        `Full name: ${step1.fullName || "-"}`,
        `Date of birth: ${dobText || "-"}`,
        `Time of birth: ${timeOfBirthText || "-"}`,
        `Place of birth: ${step1.pob || "-"}`,
        `Marriage question: ${step1.question || "-"}`,
      ].join("\n"),
    [dobText, timeOfBirthText, step1]
  );

  const selectedWhatsappCountry = useMemo(
    () => WHATSAPP_COUNTRIES.find((country) => country.code === step2.whatsappCode) || null,
    [step2.whatsappCode]
  );
  const selectedWhatsappFlag = countryCodeToFlag(selectedWhatsappCountry?.iso2);
  const selectedWhatsappIso2 = String(selectedWhatsappCountry?.iso2 || "").toLowerCase();
  const selectedWhatsappIso3 = countryIso2ToIso3(selectedWhatsappCountry?.iso2);
  const selectedWhatsappFlagSrc = selectedWhatsappIso2 ? `https://flagcdn.com/24x18/${selectedWhatsappIso2}.png` : "";
  const localCurrencyCode = useMemo(() => {
    const selectedIso2 = String(selectedWhatsappCountry?.iso2 || "").toUpperCase();
    if (selectedIso2 && ISO2_TO_CURRENCY[selectedIso2]) {
      return ISO2_TO_CURRENCY[selectedIso2];
    }

    if (typeof navigator !== "undefined") {
      const locale = String(navigator.language || "");
      const region = locale.includes("-") ? locale.split("-")[1].toUpperCase() : "";
      if (region && ISO2_TO_CURRENCY[region]) {
        return ISO2_TO_CURRENCY[region];
      }
    }

    return "USD";
  }, [selectedWhatsappCountry]);
  const filteredWhatsappCountries = useMemo(() => {
    const query = whatsappCountrySearch.trim().toLowerCase();
    if (!query) return WHATSAPP_COUNTRIES;
    return WHATSAPP_COUNTRIES.filter((country) => {
      const label = String(country.label || "").toLowerCase();
      const code = String(country.code || "").toLowerCase();
      const iso = String(country.iso2 || "").toLowerCase();
      return label.includes(query) || code.includes(query) || iso.includes(query);
    });
  }, [whatsappCountrySearch]);
  const selectedPlan = useMemo(
    () => REPORT_PLANS.find((plan) => plan.id === selectedPlanId) || REPORT_PLANS[0],
    [selectedPlanId]
  );

  function sendToChannels(_subject, body) {
    const wa = buildWhatsAppUrl(resolvedWhatsappBaseUrl, body);
    if (wa && /^(https?:|whatsapp:)/i.test(wa)) {
      try {
        // Validate final target to avoid silent failures on malformed env values.
        if (!/^whatsapp:/i.test(wa)) {
          new URL(wa);
        }
        window.location.assign(wa);
        return true;
      } catch {
        return false;
      }
    }

    return false;
  }

  function lockStep1Now() {
    const submittedAt = new Date().toISOString();
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STEP1_SESSION_KEY, JSON.stringify(step1));
      window.localStorage.setItem(STEP1_SUBMITTED_AT_KEY, submittedAt);
    }

    setSubmittedAtIso(submittedAt);
    setRemainingMs(COUNTDOWN_WINDOW_MS);
    setStep1Locked(true);
    setStep1DeliveryPending(false);
    pendingDeliveryWamidRef.current = "";
    setStage(2);
  }

  function moveToStep2WithoutLock() {
    setStep1DeliveryPending(false);
    setStep1Locked(false);
    if (stage < 2) {
      setStage(2);
    }
  }

  async function waitForMetaDelivery(providerMessageId) {
    const wamid = String(providerMessageId || "").trim();
    if (!wamid) {
      return { ok: false, status: "missing_wamid" };
    }

    const deadline = Date.now() + DELIVERY_POLL_TIMEOUT_MS;
    while (Date.now() < deadline) {
      try {
        const response = await fetch(`${API}/api/whatsapp/webhook/status/${encodeURIComponent(wamid)}`);
        const data = await response.json().catch(() => ({}));

        if (response.ok && data?.found) {
          const status = String(data?.status || "").toLowerCase();
          if (status === "delivered" || status === "read") {
            return { ok: true, status };
          }

          if (status === "failed") {
            const failureReason =
              data?.errors?.[0]?.message || data?.errors?.[0]?.title || data?.errors?.[0]?.code || "unknown failure";
            return { ok: false, status, reason: String(failureReason) };
          }
        }
      } catch {
        // Ignore transient lookup errors while polling.
      }

      await wait(DELIVERY_POLL_INTERVAL_MS);
    }

    return { ok: false, status: "pending" };
  }

  async function watchMetaDeliveryInBackground(providerMessageId) {
    const wamid = String(providerMessageId || "").trim();
    if (!wamid) {
      setStep1DeliveryPending(false);
      setError("WhatsApp delivery check could not start (missing message id). Please click Next again.");
      return;
    }

    pendingDeliveryWamidRef.current = wamid;
    const deadline = Date.now() + DELIVERY_BACKGROUND_TIMEOUT_MS;

    while (Date.now() < deadline && pendingDeliveryWamidRef.current === wamid) {
      const result = await waitForMetaDelivery(wamid);

      if (pendingDeliveryWamidRef.current !== wamid) return;

      if (result.ok) {
        setStep1DeliveryPending(false);
        pendingDeliveryWamidRef.current = "";
        setError("");
        return;
      }

      if (result.status === "failed") {
        setStep1DeliveryPending(false);
        pendingDeliveryWamidRef.current = "";
        setError(`WhatsApp delivery failed (${result.reason || "unknown reason"}). Step 1 is not locked.`);
        return;
      }

      await wait(DELIVERY_POLL_INTERVAL_MS);
    }

    if (pendingDeliveryWamidRef.current === wamid) {
      setStep1DeliveryPending(false);
      pendingDeliveryWamidRef.current = "";
      setError("WhatsApp delivery is still pending on Meta. Step 1 remains editable while you continue to Step 2.");
    }
  }

  async function handleStep1Next(event) {
    event.preventDefault();
    setError("");

    const missingStep1Fields = [];
    if (!step1.fullName.trim()) {
      missingStep1Fields.push("full name");
    }
    if (!step1.dobDay.trim() || !step1.dobMonth.trim() || !step1.dobYear.trim()) {
      missingStep1Fields.push("date of birth");
    }
    if (!step1.tobHour.trim() || !step1.tobMinute.trim()) {
      missingStep1Fields.push("time of birth");
    }
    if (!step1.pob.trim()) {
      missingStep1Fields.push("place of birth");
    }
    if (!step1.question.trim()) {
      missingStep1Fields.push("marriage question");
    }

    if (missingStep1Fields.length) {
      setError(`Please complete: ${missingStep1Fields.join(", ")}.`);
      return;
    }

    if (step1.fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    const dayNumber = Number(step1.dobDay);
    const yearNumber = Number(step1.dobYear);
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 31) {
      setError("Please enter a valid birth day (1-31).");
      return;
    }
    if (!Number.isInteger(yearNumber) || step1.dobYear.trim().length !== 4 || yearNumber < 1900 || yearNumber > 2099) {
      setError("Please enter a valid 4-digit birth year.");
      return;
    }

    const hourNumber = Number(step1.tobHour);
    const minuteNumber = Number(step1.tobMinute);
    if (!Number.isInteger(hourNumber) || hourNumber < 0 || hourNumber > 24) {
      setError("Please select birth hour from 00 to 24.");
      return;
    }
    if (!Number.isInteger(minuteNumber) || minuteNumber < 0 || minuteNumber > 60) {
      setError("Please select birth minute from 00 to 60.");
      return;
    }
    if (step1.tobMode !== "0-24" && (hourNumber < 1 || hourNumber > 12)) {
      setError(`For ${step1.tobMode}, select hour from 01 to 12.`);
      return;
    }

    pendingDeliveryWamidRef.current = "";
    setStep1Submitting(true);
    setStep1DeliveryPending(false);
    try {
      const response = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType: "psychic",
          source: "home_marriage_step1",
          name: step1.fullName.trim(),
          drop: "Marriage Reading Intake (Step 1)",
          email: String(contactEmail || "himanshu@aheadterra.com").trim(),
          message: step1Summary,
          sourceUrl: typeof window !== "undefined" ? window.location.href : "https://aheadterra.com/",
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.message || "Unable to submit details right now. Please try again.");
        return;
      }

      if (!data?.emailSent) {
        setError("Email notification did not complete. Please try Next again.");
        return;
      }

      if (!data?.whatsapp?.sent) {
        const reason = data?.whatsapp?.error || data?.whatsapp?.reason || "unknown reason";
        setError(`WhatsApp notification did not send (${reason}). Step 1 is not locked.`);
        return;
      }

      if (WHATSAPP_TEST_MODE) {
        setError("");
        moveToStep2WithoutLock();
        return;
      }

      const whatsappProvider = String(data?.whatsapp?.provider || "").toLowerCase();
      const providerMessageId = String(data?.whatsapp?.providerMessageId || "").trim();
      if (whatsappProvider === "meta") {
        const delivery = await waitForMetaDelivery(providerMessageId);
        if (!delivery.ok) {
          if (delivery.status === "failed") {
            setError(`WhatsApp delivery failed (${delivery.reason || "unknown reason"}). Step 1 is not locked.`);
            return;
          }

          setStep1DeliveryPending(true);
          setError("WhatsApp delivery is pending. You can continue to Step 2 while we keep checking in the background.");
          if (stage < 2) {
            setStage(2);
          }
          watchMetaDeliveryInBackground(providerMessageId);
          return;
        }
      }

      moveToStep2WithoutLock();
    } catch (_err) {
      setError("Unable to submit details right now. Please try again.");
    } finally {
      setStep1Submitting(false);
    }
  }

  async function handleStep2Next(event) {
    event.preventDefault();
    setError("");

    if (!step1Locked) {
      const confirmMsg = "Please click Confirm Submitted Step 1 before continuing to Step 3.";
      setError(confirmMsg);
      if (typeof window !== "undefined") {
        window.alert(confirmMsg);
      }
      return;
    }

    const cleanEmail = String(step2.email || "").trim();
    const cleanWhatsapp = String(step2.whatsapp || "").trim();

    if (!cleanEmail || !STEP2_EMAIL_REGEX.test(cleanEmail) || !cleanWhatsapp) {
      setError(STEP2_DETAILS_ERROR_MESSAGE);
      return;
    }

    setStep2Submitting(true);

    const step2Summary = [
      step1Summary,
      "",
      "Marriage Step 2 Contact Details",
      `Email: ${cleanEmail}`,
      `WhatsApp: ${selectedWhatsappFlag ? `${selectedWhatsappFlag} ` : ""}${step2.whatsappCode} ${cleanWhatsapp}`,
    ].join("\n");

    const whatsappWithCode = `${step2.whatsappCode} ${cleanWhatsapp}`.trim();

    try {
      const response = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType: "psychic",
          source: "home_marriage_step2",
          name: "Marriage Reading Step 2 Lead",
          email: cleanEmail,
          phone: whatsappWithCode,
          drop: "Marriage Reading Intake (Step 2)",
          message: step2Summary,
          sourceUrl: typeof window !== "undefined" ? window.location.href : "https://aheadterra.com/",
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.message || "Unable to submit Step 2 details right now. Please try again.");
        return;
      }

      if (!data?.emailSent) {
        setError("Email notification did not complete for Step 2. Please try Next again.");
        return;
      }

      if (!data?.whatsapp?.sent) {
        const reason = data?.whatsapp?.error || data?.whatsapp?.reason || "unknown reason";
        setError(`WhatsApp notification did not send (${reason}). Please try Next again.`);
        return;
      }

      setStage(3);
    } catch (_err) {
      setError("Unable to submit Step 2 details right now. Please try again.");
    } finally {
      setStep2Submitting(false);
    }
  }

  function handleGoBackToStep1() {
    setStage(1);
  }

  function handleEditStep1() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STEP1_SESSION_KEY);
      window.localStorage.removeItem(STEP1_SUBMITTED_AT_KEY);
      window.localStorage.removeItem(STEP2_SESSION_KEY);
      window.localStorage.removeItem(STEP_STAGE_KEY);
      window.localStorage.removeItem(STEP3_PLAN_KEY);
    }

    setSubmittedAtIso("");
    setRemainingMs(0);
    setStep1Locked(false);
    setStage(1);
  }

  function handleConfirmSubmittedStep1() {
    setError("");
    lockStep1Now();
    setTimeout(() => {
      step2EmailRef.current?.focus();
    }, 0);
  }

  function handleSessionLogout() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STEP1_SESSION_KEY);
      window.localStorage.removeItem(STEP1_SUBMITTED_AT_KEY);
      window.localStorage.removeItem(STEP2_SESSION_KEY);
      window.localStorage.removeItem(STEP_STAGE_KEY);
      window.localStorage.removeItem(STEP3_PLAN_KEY);
    }

    setSubmittedAtIso("");
    setRemainingMs(0);
    setStep1Locked(false);
    setStage(1);
  }

  function handleUnlockReportPayment() {
    if (typeof window === "undefined") return;
    const returnUrl = new URL(window.location.href);
    returnUrl.searchParams.set("marriageStep", "3");
    returnUrl.searchParams.set("paymentReturn", "1");
    const payUrl = `/pay?source=marriage-step3&plan=${encodeURIComponent(selectedPlan.id)}&amount=${encodeURIComponent(
      String(selectedPlan.amount)
    )}&next=${encodeURIComponent(returnUrl.toString())}`;
    window.location.assign(payUrl);
  }

  return (
    <section
      id="marriage-process-framework"
      style={{
        margin: "0 0 14px",
        padding: "12px",
        borderRadius: 16,
        background:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(240, 249, 255, 0.98) 100%), repeating-linear-gradient(0deg, rgba(148, 163, 184, 0.07) 0, rgba(148, 163, 184, 0.07) 1px, transparent 1px, transparent 10px)",
        border: "1px solid #c8d8ea",
        boxShadow: "0 18px 44px rgba(11, 31, 58, 0.14)",
        overflow: "hidden",
      }}
    >
      <p
        style={{
          margin: "0 0 6px",
          color: "#0f766e",
          fontWeight: 800,
          fontSize: 12,
          letterSpacing: 0.3,
        }}
      >
        SECTION 3: The Marriage Prediction Process (Framework)
      </p>
      <h2
        style={{
          margin: "0 0 10px",
          color: "#0b1f3a",
          fontSize: "clamp(19px, 2.2vw, 25px)",
          lineHeight: 1.25,
          fontFamily: "Playfair Display, Cormorant Garamond, Georgia, serif",
        }}
      >
        How It Works: 3 Steps to Clarity
      </h2>

      <div
        aria-label="Marriage process diagram"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "#ecfeff", border: "1px solid #99f6e4", borderRadius: 10, padding: "8px 10px" }}>
          <span style={{ width: 24, height: 24, borderRadius: 999, background: "#0f766e", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>1</span>
          <strong style={{ color: "#134e4a", fontSize: 13 }}>Share Your Chart</strong>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 10, padding: "8px 10px" }}>
          <span style={{ width: 24, height: 24, borderRadius: 999, background: "#1d4ed8", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>2</span>
          <strong style={{ color: "#1e3a8a", fontSize: 13 }}>Deep Analysis</strong>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 10, padding: "8px 10px" }}>
          <span style={{ width: 24, height: 24, borderRadius: 999, background: "#c2410c", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>3</span>
          <strong style={{ color: "#9a3412", fontSize: 13 }}>Get Your Timeline</strong>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 10,
        }}
      >
        <article
          ref={step1SectionRef}
          tabIndex={-1}
          style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 12, padding: "10px 11px" }}
        >
          <h3 style={{ margin: "0 0 5px", fontSize: 15, color: "#0b1f3a" }}>Step 1: Share Your Chart</h3>
          <p style={{ margin: "0 0 6px", color: "#2f4968", fontSize: 13, lineHeight: 1.5 }}>
            Birth details + your specific marriage question.
          </p>
          <p style={{ margin: 0, color: "#0f766e", fontSize: 12, lineHeight: 1.45, fontWeight: 700 }}>
            Easy: Simple form, zero complexity.
          </p>

          <form onSubmit={handleStep1Next} style={{ marginTop: 8, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <label style={{ gridColumn: "1 / -1", display: "grid", gap: 4, color: "#334155", fontSize: 11, fontWeight: 700 }}>
              Full Name
              <input
                id="consultation-full-name"
                type="text"
                placeholder="Your full name"
                value={step1.fullName}
                onChange={(e) => setStep1((prev) => ({ ...prev, fullName: e.target.value }))}
                disabled={isStep1Locked}
                autoComplete="name"
                style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12 }}
              />
            </label>
            <div style={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: "0.9fr 1.1fr 1fr", gap: 6 }}>
              <select
                value={step1.dobDay}
                onChange={(e) => setStep1((prev) => ({ ...prev, dobDay: e.target.value }))}
                disabled={isStep1Locked}
                style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12, background: "#fff" }}
                aria-label="Date of birth day"
              >
                <option value="">DD</option>
                {DOB_DAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
              <select
                value={step1.dobMonth}
                onChange={(e) => setStep1((prev) => ({ ...prev, dobMonth: e.target.value }))}
                disabled={isStep1Locked}
                style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12, background: "#fff" }}
                aria-label="Date of birth month"
              >
                <option value="">MMM</option>
                {DOB_MONTHS.map((month) => (
                  <option key={month} value={month}>
                    {month}
                  </option>
                ))}
              </select>
              <select
                value={step1.dobYear}
                onChange={(e) => setStep1((prev) => ({ ...prev, dobYear: e.target.value }))}
                disabled={isStep1Locked}
                style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12, background: "#fff" }}
                aria-label="Date of birth year"
              >
                <option value="">YYYY</option>
                {DOB_YEARS.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <p style={{ margin: "0 0 2px", color: "#475569", fontSize: 11, gridColumn: "1 / -1" }}>
              Date of birth format: DD MMM YYYY (example: 12 Jun 1984)
            </p>
            <div
              style={{
                gridColumn: "1 / -1",
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 6,
              }}
            >
              <select
                value={step1.tobHour}
                onChange={(e) => setStep1((prev) => ({ ...prev, tobHour: e.target.value }))}
                disabled={isStep1Locked}
                style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12, background: "#fff" }}
                aria-label="Birth hour"
              >
                <option value="">HH</option>
                {TOB_HOURS.map((hour) => (
                  <option key={hour} value={hour}>
                    {hour}
                  </option>
                ))}
              </select>
              <select
                value={step1.tobMinute}
                onChange={(e) => setStep1((prev) => ({ ...prev, tobMinute: e.target.value }))}
                disabled={isStep1Locked}
                style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12, background: "#fff" }}
                aria-label="Birth minute"
              >
                <option value="">MM</option>
                {TOB_MINUTES.map((minute) => (
                  <option key={minute} value={minute}>
                    {minute}
                  </option>
                ))}
              </select>
              <select
                value={step1.tobMode}
                onChange={(e) =>
                  setStep1((prev) => ({
                    ...prev,
                    tobMode: e.target.value,
                  }))
                }
                disabled={isStep1Locked}
                style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12, background: "#fff" }}
                aria-label="Time format"
              >
                <option value="0-24">0-24</option>
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </div>
            <p style={{ margin: "0 0 2px", color: "#475569", fontSize: 11, gridColumn: "1 / -1" }}>
              Time format: select HH (00-24), MM (00-60), and mode 0-24/AM/PM
            </p>
            <input
              type="text"
              placeholder="Place of birth (City, Country)"
              value={step1.pob}
              onChange={(e) => setStep1((prev) => ({ ...prev, pob: e.target.value }))}
              disabled={isStep1Locked}
              list="birth-place-suggestions"
              autoComplete="address-level2"
              style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12, gridColumn: "1 / -1" }}
            />
            <datalist id="birth-place-suggestions">
              {placeSuggestions.map((place) => (
                <option key={place} value={place} />
              ))}
            </datalist>
            <p style={{ margin: "0 0 2px", color: "#475569", fontSize: 11, gridColumn: "1 / -1" }}>
              Place format: City, Country (examples: Amritsar, India or New York, New York, USA)
              {placeLoading ? " - loading more cities..." : ""}
            </p>
            <textarea
              placeholder="Your question(s)"
              rows={2}
              value={step1.question}
              onChange={(e) => setStep1((prev) => ({ ...prev, question: e.target.value }))}
              disabled={isStep1Locked}
              style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12, resize: "vertical", gridColumn: "1 / -1", fontFamily: "inherit" }}
            />
            <button
              type="submit"
              disabled={step1Submitting || step1DeliveryPending || isStep1Locked}
              style={{
                gridColumn: "1 / -1",
                textAlign: "center",
                border: "none",
                background: "#0f766e",
                color: "#fff",
                fontWeight: 800,
                fontSize: 12,
                padding: "8px 10px",
                borderRadius: 8,
                cursor: step1Submitting || step1DeliveryPending || isStep1Locked ? "not-allowed" : "pointer",
                opacity: step1Submitting || step1DeliveryPending || isStep1Locked ? 0.72 : 1,
              }}
            >
              {step1Submitting
                ? "Submitting..."
                : step1DeliveryPending
                  ? "Confirming WhatsApp Delivery..."
                  : isStep1Locked
                    ? "Step 1 Submitted"
                    : "Next"}
            </button>
            {step1DeliveryPending && (
              <p style={{ margin: 0, color: "#1d4ed8", fontSize: 11, gridColumn: "1 / -1", fontWeight: 700 }}>
                Waiting for WhatsApp webhook delivery confirmation. No need to click Next again.
              </p>
            )}
            {isStep1Locked && (
              <p style={{ margin: 0, color: "#0f766e", fontSize: 11, gridColumn: "1 / -1", fontWeight: 700 }}>
                Step 1 is locked for analysis. Use Edit in Step 2 to update details.
              </p>
            )}
          </form>
        </article>

        <article ref={step2SectionRef} tabIndex={-1} style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 12, padding: "10px 11px" }}>
          <h3 style={{ margin: "0 0 5px", fontSize: 15, color: "#0b1f3a" }}>Step 2: Deep Analysis</h3>
          <p style={{ margin: "0 0 6px", color: "#2f4968", fontSize: 13, lineHeight: 1.5 }}>
            <a href="/d1-lagna-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D1 (Lagna)</a>
            {" / "}
            <a href="/d9-navamsa-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D9 (Navamsa)</a>
            {" + 7th house transits + Dasha periods."}
          </p>
          <p style={{ margin: "0 0 8px", color: "#1d4ed8", fontSize: 12, lineHeight: 1.45, fontWeight: 700 }}>
            New/Safe: Most astrologers skip the vital D9 chart. Himanshu specializes in it, backed by a proven Vedic method and 15 years of experience.
          </p>

          {stage >= 2 && (
            <>
              <div style={{ margin: "0 0 8px", padding: "8px 9px", borderRadius: 8, background: "#f1f5f9", border: "1px solid #cbd5e1" }}>
                <p style={{ margin: "0 0 4px", color: "#0b1f3a", fontSize: 12, fontWeight: 800 }}>Review your submitted Step 1 details</p>
                <p style={{ margin: "0 0 2px", color: "#334155", fontSize: 12 }}>Date of birth: {dobText || "-"}</p>
                <p style={{ margin: "0 0 2px", color: "#334155", fontSize: 12 }}>Time of birth: {timeOfBirthText || "-"}</p>
                <p style={{ margin: "0 0 2px", color: "#334155", fontSize: 12 }}>Place of birth: {step1.pob || "-"}</p>
                <p style={{ margin: 0, color: "#334155", fontSize: 12 }}>Your question(s): {step1.question || "-"}</p>
              </div>
              {!step1Locked ? (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 8 }}>
                  <button
                    type="button"
                    onClick={handleEditStep1}
                    style={{ border: "1px solid #0f766e", background: "#ecfeff", color: "#0f766e", fontWeight: 700, fontSize: 12, padding: "7px 8px", borderRadius: 8, cursor: "pointer" }}
                  >
                    Edit Submitted Step 1
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmSubmittedStep1}
                    style={{ border: "1px solid #1d4ed8", background: "#1d4ed8", color: "#fff", fontWeight: 700, fontSize: 12, padding: "7px 8px", borderRadius: 8, cursor: "pointer" }}
                  >
                    Confirm Submitted Step 1
                  </button>
                </div>
              ) : (
                <>
                  <p style={{ margin: "0 0 8px", color: "#0f766e", fontSize: 12, lineHeight: 1.45, fontWeight: 700 }}>
                    Thank you for sharing your details. I will start the analysis as soon as possible, usually within a few hours and no later than 48 hours. Meanwhile, please fill in your email and WhatsApp.
                  </p>
                  {submittedAtIso && remainingMs > 0 && (
                    <div style={{ margin: "0 0 8px", padding: "8px 9px", borderRadius: 8, background: "#eff6ff", border: "1px solid #bfdbfe" }}>
                      <p style={{ margin: 0, color: "#1e3a8a", fontSize: 12, fontWeight: 700 }}>
                        You will get your report within: {formatCountdown(remainingMs)} (Timer)
                      </p>
                    </div>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={handleSessionLogout}
                style={{ width: "100%", border: "1px solid #b91c1c", background: "#fef2f2", color: "#b91c1c", fontWeight: 700, fontSize: 12, padding: "7px 8px", borderRadius: 8, cursor: "pointer", marginBottom: 8 }}
              >
                Log out or restart session
              </button>
              <form onSubmit={handleStep2Next} style={{ display: "grid", gridTemplateColumns: "1fr", gap: 6 }}>
                <input
                  ref={step2EmailRef}
                  type="email"
                  placeholder="Your email"
                  value={step2.email}
                  onChange={(e) => {
                    setStep2((prev) => ({ ...prev, email: e.target.value }));
                    if (error === STEP2_DETAILS_ERROR_MESSAGE) {
                      setError("");
                    }
                  }}
                  style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12 }}
                />
                <div style={{ display: "grid", gridTemplateColumns: "minmax(180px, 220px) 1fr", gap: 6 }}>
                  <div ref={whatsappCountryMenuRef} style={{ position: "relative" }}>
                    <button
                      type="button"
                      onClick={() => setWhatsappCountryMenuOpen((open) => !open)}
                      style={{
                        width: "100%",
                        border: "1px solid #cbd5e1",
                        borderRadius: 8,
                        padding: "7px 8px",
                        fontSize: 12,
                        color: "#0f172a",
                        background: "#fff",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 6,
                      }}
                    >
                      <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                        {selectedWhatsappFlagSrc ? (
                          <img
                            src={selectedWhatsappFlagSrc}
                            alt={`${selectedWhatsappCountry?.label || "Country"} flag`}
                            width={20}
                            height={15}
                            style={{ borderRadius: 2, border: "1px solid #cbd5e1", objectFit: "cover", background: "#fff", flexShrink: 0 }}
                          />
                        ) : (
                          <span style={{ fontSize: 12, flexShrink: 0 }}>{selectedWhatsappFlag || ""}</span>
                        )}
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {step2.whatsappCode} {selectedWhatsappIso3 || ""}
                        </span>
                      </span>
                      <span style={{ color: "#64748b", fontSize: 11, flexShrink: 0 }}>{whatsappCountryMenuOpen ? "^" : "v"}</span>
                    </button>

                    {whatsappCountryMenuOpen && (
                      <div
                        style={{
                          position: "absolute",
                          bottom: "calc(100% + 4px)",
                          left: 0,
                          width: 320,
                          maxWidth: "calc(100vw - 44px)",
                          zIndex: 60,
                          background: "#fff",
                          border: "1px solid #cbd5e1",
                          borderRadius: 10,
                          boxShadow: "0 14px 30px rgba(15, 23, 42, 0.18)",
                          overflow: "hidden",
                        }}
                      >
                        <div style={{ padding: 8, borderBottom: "1px solid #e2e8f0" }}>
                          <input
                            type="text"
                            value={whatsappCountrySearch}
                            onChange={(e) => setWhatsappCountrySearch(e.target.value)}
                            placeholder="Search Country..."
                            style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 7, padding: "7px 8px", fontSize: 12 }}
                          />
                        </div>
                        <div style={{ maxHeight: 300, overflowY: "auto" }}>
                          {filteredWhatsappCountries.map((country) => {
                            const countryIso2 = String(country.iso2 || "").toLowerCase();
                            const countryIso3 = countryIso2ToIso3(country.iso2);
                            const flagSrc = countryIso2 ? `https://flagcdn.com/24x18/${countryIso2}.png` : "";
                            const isSelected = country.code === step2.whatsappCode;
                            return (
                              <button
                                key={country.iso2}
                                type="button"
                                onClick={() => {
                                  setStep2((prev) => ({ ...prev, whatsappCode: country.code }));
                                  setWhatsappCountryMenuOpen(false);
                                  setWhatsappCountrySearch("");
                                }}
                                style={{
                                  width: "100%",
                                  border: "none",
                                  background: isSelected ? "#eff6ff" : "#fff",
                                  padding: "8px 10px",
                                  fontSize: 12,
                                  color: "#0f172a",
                                  textAlign: "left",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                  cursor: "pointer",
                                }}
                              >
                                {flagSrc ? (
                                  <img
                                    src={flagSrc}
                                    alt={`${country.label} flag`}
                                    width={22}
                                    height={16}
                                    style={{ borderRadius: 2, border: "1px solid #cbd5e1", objectFit: "cover", background: "#fff", flexShrink: 0 }}
                                  />
                                ) : (
                                  <span style={{ width: 22, fontSize: 12, flexShrink: 0 }}>{countryCodeToFlag(country.iso2)}</span>
                                )}
                                <span>{country.code} {countryIso3}</span>
                              </button>
                            );
                          })}
                          {!filteredWhatsappCountries.length && (
                            <p style={{ margin: 0, padding: "9px 10px", color: "#64748b", fontSize: 12 }}>
                              No country found.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="Your WhatsApp number"
                    value={step2.whatsapp}
                    onChange={(e) => {
                      setStep2((prev) => ({ ...prev, whatsapp: e.target.value }));
                      if (error === STEP2_DETAILS_ERROR_MESSAGE) {
                        setError("");
                      }
                    }}
                    style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "7px 8px", fontSize: 12 }}
                  />
                </div>
                {(selectedWhatsappCountry || step2.whatsappCode) && (
                  <div style={{ margin: "0 0 2px", display: "flex", alignItems: "center", gap: 6 }}>
                    {selectedWhatsappFlagSrc ? (
                      <img
                        src={selectedWhatsappFlagSrc}
                        alt={`${selectedWhatsappCountry?.label || "Country"} flag`}
                        width={20}
                        height={15}
                        style={{ borderRadius: 2, border: "1px solid #cbd5e1", objectFit: "cover", background: "#fff" }}
                      />
                    ) : (
                      <span style={{ fontSize: 12 }}>{selectedWhatsappFlag || ""}</span>
                    )}
                    <p style={{ margin: 0, color: "#334155", fontSize: 11, fontWeight: 700 }}>
                      Selected country: {step2.whatsappCode} {selectedWhatsappIso3 || ""}
                    </p>
                  </div>
                )}
                {error === STEP2_DETAILS_ERROR_MESSAGE && (
                  <p style={{ margin: "0 0 2px", color: "#b91c1c", fontSize: 11, fontWeight: 700 }}>
                    {STEP2_DETAILS_ERROR_MESSAGE}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={step2Submitting}
                  style={{
                    border: "none",
                    background: "#1d4ed8",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 12,
                    padding: "8px 10px",
                    borderRadius: 8,
                    cursor: step2Submitting ? "wait" : "pointer",
                    opacity: step2Submitting ? 0.7 : 1,
                  }}
                >
                  {step2Submitting ? "Sending..." : "Next"}
                </button>
              </form>
            </>
          )}
        </article>

        <article style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 12, padding: "10px 11px" }}>
          <h3 style={{ margin: "0 0 5px", fontSize: 15, color: "#0b1f3a" }}>Step 3: Get Your Timeline</h3>
          <p style={{ margin: "0 0 6px", color: "#2f4968", fontSize: 13, lineHeight: 1.5 }}>
            Exact windows, compatibility markers, red flags, and clear action steps.
          </p>
          <p style={{ margin: 0, color: "#c2410c", fontSize: 12, lineHeight: 1.45, fontWeight: 700 }}>
            Big: Know your true marriage timing within 48 hours for life-changing clarity.
          </p>
          {submittedAtIso && remainingMs > 0 && (
            <div style={{ margin: "8px 0 0", padding: "8px 9px", borderRadius: 8, background: "#eff6ff", border: "1px solid #bfdbfe" }}>
              <p style={{ margin: 0, color: "#1e3a8a", fontSize: 12, fontWeight: 700 }}>
                You will get your report within: {formatCountdown(remainingMs)} (Timer)
              </p>
            </div>
          )}
          {stage >= 3 && (
            <div style={{ margin: "8px 0 0", display: "grid", gap: 8 }}>
              <div style={{ padding: "8px 9px", borderRadius: 8, border: "1px solid #99f6e4", background: "#ecfeff" }}>
                <p style={{ margin: 0, color: "#0f766e", fontSize: 12, lineHeight: 1.45, fontWeight: 800 }}>
                  Your report is getting prepared{".".repeat(preparingDotCount)}
                </p>
                <p style={{ margin: "5px 0 0", color: "#155e75", fontSize: 12, lineHeight: 1.4, fontWeight: 700 }}>
                  Please make payment to get a 100% fruitful report and unlock full insights.
                </p>
              </div>

              <div ref={step3PlansRef} style={{ display: "grid", gap: 6 }}>
                {REPORT_PLANS.map((plan) => {
                  const isActive = selectedPlanId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      data-plan-id={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      style={{
                        border: isActive ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                        borderRadius: 10,
                        background: isActive ? "linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)" : "#fff",
                        color: "#0f172a",
                        padding: "9px 10px",
                        textAlign: "left",
                        display: "grid",
                        gap: 2,
                        boxShadow: isActive ? "0 0 0 2px rgba(30, 64, 175, 0.18), 0 10px 20px rgba(30, 64, 175, 0.12)" : "none",
                        transform: isActive ? "translateY(-1px)" : "none",
                        transition: "all 140ms ease",
                      }}
                    >
                      {isActive ? (
                        <span style={{ fontSize: 10, fontWeight: 800, color: "#1e3a8a", textTransform: "uppercase", letterSpacing: 0.4 }}>
                          Selected Plan
                        </span>
                      ) : null}
                      <span style={{ fontSize: 13, fontWeight: 800 }}>{plan.title}</span>
                      <span style={{ fontSize: 12, fontWeight: 800, color: "#0b4f6c" }}>
                        ${plan.amount} (~{toLocalPriceLabel(plan.amount, localCurrencyCode)})
                      </span>
                      <span style={{ fontSize: 12, color: "#334155", fontWeight: 700 }}>{plan.summary}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleUnlockReportPayment}
                style={{
                  border: "none",
                  background: "linear-gradient(135deg, #0f766e 0%, #1d4ed8 100%)",
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 800,
                  borderRadius: 10,
                  padding: "10px 12px",
                  cursor: "pointer",
                }}
              >
                Unlock Report by Making Payment - ${selectedPlan.amount} (~{toLocalPriceLabel(selectedPlan.amount, localCurrencyCode)})
              </button>
            </div>
          )}
        </article>
      </div>

      {error && error !== STEP2_DETAILS_ERROR_MESSAGE && (
        <p style={{ margin: "10px 0 0", color: "#b91c1c", fontSize: 12, fontWeight: 700 }}>
          {error}
        </p>
      )}
    </section>
  );
}
