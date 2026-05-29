"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";

const DEFAULT_WHATSAPP_BASE_URL = "https://wa.me/919336254564";
const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
const WHATSAPP_BASE_URL = ENV_WHATSAPP_BASE_URL.includes("9336254564")
  ? ENV_WHATSAPP_BASE_URL
  : DEFAULT_WHATSAPP_BASE_URL;
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";
const INTAKE_BIRTH_PREFILL_KEY = "aheadterra.consultation.birthPrefill.v1";
const LOCATION_SUGGEST_DEBOUNCE_MS = 260;
const LOCATION_SUGGEST_MIN_CHARS = 2;

function normalizeClientFallbackLabel(displayName) {
  const raw = String(displayName || "").trim();
  if (!raw) return "";
  const parts = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length <= 3) return parts.join(", ");
  return `${parts[0]}, ${parts[parts.length - 2]}, ${parts[parts.length - 1]}`;
}

function buildWhatsAppUrl(baseUrl, text) {
  const safeBase = String(baseUrl || "").trim() || DEFAULT_WHATSAPP_BASE_URL;
  try {
    const url = new URL(safeBase);
    url.searchParams.set("text", text);
    return url.toString();
  } catch {
    const encoded = encodeURIComponent(text);
    return safeBase.includes("?")
      ? `${safeBase}&text=${encoded}`
      : `${safeBase}?text=${encoded}`;
  }
}

export default function ConsultationIntakeAndPay({ offers }) {
  const { data: session } = useSession();
  const [selectedSource, setSelectedSource] = useState(offers?.[0]?.source || "");
  const [selectionContextSource, setSelectionContextSource] = useState("");
  const [hasExplicitOfferSelection, setHasExplicitOfferSelection] = useState(false);
  const fullNameInputRef = useRef(null);
  const fullNameTouchedRef = useRef(false);
  const [fullName, setFullName] = useState("");
  const [fullNameAutofillSource, setFullNameAutofillSource] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [birthPlaceSuggestions, setBirthPlaceSuggestions] = useState([]);
  const [birthPlaceSuggestOpen, setBirthPlaceSuggestOpen] = useState(false);
  const [birthPlaceSuggestLoading, setBirthPlaceSuggestLoading] = useState(false);
  const [birthPlaceSuggestError, setBirthPlaceSuggestError] = useState("");
  const [birthPlaceSuggestHasTypedQuery, setBirthPlaceSuggestHasTypedQuery] = useState(false);
  const [birthPlaceGeoLoading, setBirthPlaceGeoLoading] = useState(false);
  const birthPlaceAbortRef = useRef(null);
  const skipNextBirthPlaceSuggestRef = useRef(false);
  const [question, setQuestion] = useState("");
  const [selectedQuestion, setSelectedQuestion] = useState("");
  const [selectedPriceDisplay, setSelectedPriceDisplay] = useState("");
  const [selectedPriceUsd, setSelectedPriceUsd] = useState(null);
  const [selectedPackageTitleOverride, setSelectedPackageTitleOverride] = useState("");
  const [selectedFocus, setSelectedFocus] = useState("");
  const [selectedBudget, setSelectedBudget] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [error, setError] = useState("");

  const selectedOffer = useMemo(
    () => offers.find((offer) => offer.source === selectedSource) || offers[0],
    [offers, selectedSource]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    const preselectedOffer = params.get("offer") || "";
    const contextSource = params.get("source") || "";
    const prefilledQuestion = params.get("question") || "";
    const selectedQuestionParam = params.get("selectedQuestion") || "";
    const selectedPriceDisplayParam = params.get("selectedPriceDisplay") || "";
    const selectedPriceUsdParam = params.get("selectedPriceUsd") || "";
    const selectedPackageTitleParam = params.get("selectedPackageTitle") || "";
    const selectedFocusParam = params.get("selectedFocus") || "";
    const selectedBudgetParam = params.get("selectedBudget") || "";

    if (preselectedOffer) {
      const found = offers.find((offer) => offer.source === preselectedOffer);
      if (found) {
        setSelectedSource(found.source);
        setHasExplicitOfferSelection(true);
      } else {
        // Still treat as explicit selection so summary card appears.
        setHasExplicitOfferSelection(true);
      }
    }

    if (
      selectedQuestionParam ||
      selectedPriceDisplayParam ||
      selectedPriceUsdParam ||
      selectedPackageTitleParam ||
      selectedFocusParam ||
      selectedBudgetParam
    ) {
      setHasExplicitOfferSelection(true);
    }

    if (prefilledQuestion) {
      setQuestion(prefilledQuestion);
    }

    if (selectedQuestionParam) {
      setSelectedQuestion(selectedQuestionParam);
    }

    if (selectedPriceDisplayParam) {
      setSelectedPriceDisplay(selectedPriceDisplayParam);
    }

    if (selectedPackageTitleParam) {
      setSelectedPackageTitleOverride(selectedPackageTitleParam);
    }

    if (selectedFocusParam) {
      setSelectedFocus(selectedFocusParam);
    }

    if (selectedBudgetParam) {
      setSelectedBudget(selectedBudgetParam);
    }

    if (contextSource) {
      setSelectionContextSource(contextSource);
    }

    const parsedUsd = Number(selectedPriceUsdParam);
    if (Number.isFinite(parsedUsd) && parsedUsd >= 0) {
      setSelectedPriceUsd(parsedUsd);
    }
  }, [offers]);

  useEffect(() => {
    if ((window.location.hash || "") !== "#consultation-full-name") return;
    const timer = window.setTimeout(() => {
      const input = fullNameInputRef.current;
      if (!input) return;
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus();
    }, 80);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const uniqueSuffix =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID().slice(0, 8)
        : Math.random().toString(36).slice(2, 10);
    setPaymentRef(`AT-${Date.now()}-${uniqueSuffix}`);
  }, [selectedSource]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(INTAKE_BIRTH_PREFILL_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object") return;
      if (saved.birthDate && !birthDate) setBirthDate(String(saved.birthDate));
      if (saved.birthTime && !birthTime) setBirthTime(String(saved.birthTime));
      if (saved.birthPlace && !birthPlace) setBirthPlace(String(saved.birthPlace));
    } catch {
      // Ignore malformed local storage values.
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const payload = {
      birthDate: birthDate || "",
      birthTime: birthTime || "",
      birthPlace: birthPlace || "",
    };

    const hasAnyValue = Boolean(payload.birthDate || payload.birthTime || payload.birthPlace);
    if (!hasAnyValue) {
      localStorage.removeItem(INTAKE_BIRTH_PREFILL_KEY);
      return;
    }

    localStorage.setItem(INTAKE_BIRTH_PREFILL_KEY, JSON.stringify(payload));
  }, [birthDate, birthTime, birthPlace]);

  useEffect(() => {
    const q = String(birthPlace || "").trim();

    if (skipNextBirthPlaceSuggestRef.current) {
      skipNextBirthPlaceSuggestRef.current = false;
      setBirthPlaceSuggestLoading(false);
      return;
    }

    if (q.length < LOCATION_SUGGEST_MIN_CHARS) {
      if (birthPlaceAbortRef.current) {
        birthPlaceAbortRef.current.abort();
        birthPlaceAbortRef.current = null;
      }
      setBirthPlaceSuggestions([]);
      setBirthPlaceSuggestOpen(false);
      setBirthPlaceSuggestLoading(false);
      setBirthPlaceSuggestError("");
      setBirthPlaceSuggestHasTypedQuery(false);
      return;
    }

    setBirthPlaceSuggestHasTypedQuery(true);
    setBirthPlaceSuggestOpen(true);

    const timer = window.setTimeout(async () => {
      if (birthPlaceAbortRef.current) {
        birthPlaceAbortRef.current.abort();
      }

      const controller = new AbortController();
      birthPlaceAbortRef.current = controller;
      setBirthPlaceSuggestLoading(true);
      setBirthPlaceSuggestError("");

      try {
        const res = await fetch(`/api/location-suggest?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error("location_suggest_request_failed");
        }
        const data = await res.json().catch(() => ({}));
        let suggestions = Array.isArray(data?.suggestions)
          ? data.suggestions
              .map((item) => String(item?.label || "").trim())
              .filter(Boolean)
          : [];

        // Browser fallback if server-side providers return nothing.
        if (!suggestions.length) {
          const fallbackUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=en&q=${encodeURIComponent(q)}`;
          const fallbackRes = await fetch(fallbackUrl, { signal: controller.signal });
          const fallbackData = await fallbackRes.json().catch(() => []);
          const fallbackSuggestions = Array.isArray(fallbackData)
            ? fallbackData
                .map((item) => normalizeClientFallbackLabel(item?.display_name))
                .filter(Boolean)
            : [];

          if (fallbackSuggestions.length) {
            const deduped = Array.from(new Set(fallbackSuggestions.map((item) => item.toLowerCase())));
            const dedupeMap = new Map();
            fallbackSuggestions.forEach((item) => {
              const key = item.toLowerCase();
              if (!dedupeMap.has(key)) dedupeMap.set(key, item);
            });
            suggestions = deduped.map((key) => dedupeMap.get(key)).filter(Boolean);
          }
        }

        setBirthPlaceSuggestions(suggestions);
      } catch (err) {
        if (err?.name !== "AbortError") {
          setBirthPlaceSuggestions([]);
          setBirthPlaceSuggestError("Could not load place suggestions right now.");
        }
      } finally {
        setBirthPlaceSuggestLoading(false);
      }
    }, LOCATION_SUGGEST_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [birthPlace]);

  useEffect(() => {
    if (fullNameTouchedRef.current || fullName.trim()) return;
    const sessionName = String(session?.user?.name || "").trim();
    if (!sessionName) return;
    setFullName(sessionName);
    setFullNameAutofillSource("Google profile");
  }, [session, fullName]);

  useEffect(() => {
    let ignore = false;
    if (fullNameTouchedRef.current || fullName.trim()) return;
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : "";
    if (!token) return;

    fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (ignore) return;
        const apiName = String(data?.user?.name || "").trim();
        if (!apiName) return;
        setFullName((current) => (current.trim() ? current : apiName));
        setFullNameAutofillSource((current) => current || "Saved account profile");
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, [fullName]);

  const resolvedPaymentRef = paymentRef || "AT-PENDING";
  const resolvedPriceDisplay = selectedPriceDisplay || selectedOffer?.price || "N/A";
  const resolvedPriceUsd = Number.isFinite(selectedPriceUsd) ? selectedPriceUsd : selectedOffer?.priceUsd || 21;
  const hasCustomPackageOverride = Boolean(selectedPackageTitleOverride || selectedFocus || selectedBudget);
  const isMostAskedSelection =
    selectionContextSource === "home_offer_most_asked" ||
    selectedSource === "home_offer_most_asked" ||
    (Boolean(selectedQuestion) && !hasCustomPackageOverride);
  const selectedPackageTitle = isMostAskedSelection
    ? "What's bothering you most? ✨"
    : selectedPackageTitleOverride || selectedOffer?.title || "Consultation";
  const checkoutCurrency = resolvedPriceDisplay.includes("₹") || resolvedPriceDisplay.toUpperCase().includes("INR")
    ? "INR"
    : "USD";

  const intakeText = useMemo(() => {
    return [
      "Consultation Intake",
      `Offer: ${selectedPackageTitle}`,
      ...(isMostAskedSelection && selectedQuestion ? [`Selected Question: ${selectedQuestion}`] : []),
      ...(selectedFocus ? [`Selected Focus: ${selectedFocus}`] : []),
      ...(selectedBudget ? [`Selected Budget: ${selectedBudget}`] : []),
      `Price: ${resolvedPriceDisplay}`,
      `Name: ${fullName || "Not provided"}`,
      `Birth Date: ${birthDate || "Not provided"}`,
      `Birth Time: ${birthTime || "Not provided"}`,
      `Birth Place: ${birthPlace || "Not provided"}`,
      `Question: ${question || "Not provided"}`,
      `Payment Ref: ${resolvedPaymentRef}`,
      `Source: ${selectedOffer?.source || "homepage_intake"}`,
    ].join("\n");
  }, [
    selectedOffer,
    selectedPackageTitle,
    isMostAskedSelection,
    selectedQuestion,
    selectedFocus,
    selectedBudget,
    fullName,
    birthDate,
    birthTime,
    birthPlace,
    question,
    resolvedPaymentRef,
    resolvedPriceDisplay,
  ]);

  const checkoutHref = `/pay/checkout?amount=${resolvedPriceUsd}&ref=${encodeURIComponent(
    resolvedPaymentRef
  )}&source=${encodeURIComponent(selectedOffer?.source || "homepage_intake")}&title=${encodeURIComponent(
    selectedPackageTitle
  )}&display=${encodeURIComponent(resolvedPriceDisplay)}&currency=${encodeURIComponent(checkoutCurrency)}&name=${encodeURIComponent(fullName || "")}`;

  const whatsappHref = buildWhatsAppUrl(
    WHATSAPP_BASE_URL,
    `Hi, I have filled my consultation details.\n\n${intakeText}`
  );

  const handlePay = () => {
    const hasBirthDate = Boolean(String(birthDate || "").trim());
    const hasBirthPlace = Boolean(String(birthPlace || "").trim());
    const hasQuestion = Boolean(String(question || "").trim());

    if (!hasQuestion) {
      setError("Please enter your question before payment.");
      return;
    }

    if (!hasBirthDate && !hasBirthPlace) {
      setError("Please enter your birth date and birth place before payment.");
      return;
    }

    if (!hasBirthDate) {
      setError("Please enter your birth date before payment.");
      return;
    }

    if (!hasBirthPlace) {
      setError("Please enter your birth place before payment.");
      return;
    }
    setError("");
    window.location.assign(checkoutHref);
  };

  const copyDetails = async () => {
    try {
      await navigator.clipboard.writeText(intakeText);
      setError("Details copied. After payment, send them on WhatsApp.");
    } catch {
      setError("Could not copy automatically. Please send details on WhatsApp.");
    }
  };

  const applyBirthPlaceSuggestion = (value) => {
    const nextValue = String(value || "").trim();
    if (!nextValue) return;
    if (birthPlaceAbortRef.current) {
      birthPlaceAbortRef.current.abort();
      birthPlaceAbortRef.current = null;
    }
    skipNextBirthPlaceSuggestRef.current = true;
    setBirthPlace(nextValue);
    setBirthPlaceSuggestions([]);
    setBirthPlaceSuggestOpen(false);
    setBirthPlaceSuggestLoading(false);
    setBirthPlaceSuggestHasTypedQuery(false);
    setBirthPlaceSuggestError("");
  };

  const autofillBirthPlaceFromGeo = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setBirthPlaceSuggestError("Location permission is not available in this browser.");
      return;
    }

    setBirthPlaceGeoLoading(true);
    setBirthPlaceSuggestError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = Number(position?.coords?.latitude);
        const lng = Number(position?.coords?.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          setBirthPlaceGeoLoading(false);
          setBirthPlaceSuggestError("Could not detect your location coordinates.");
          return;
        }

        try {
          const res = await fetch(`/api/location-suggest?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
          const data = await res.json().catch(() => ({}));
          const first = Array.isArray(data?.suggestions) && data.suggestions.length
            ? String(data.suggestions[0]?.label || "").trim()
            : "";

          if (first) {
            applyBirthPlaceSuggestion(first);
          } else {
            setBirthPlaceSuggestError("Could not resolve location to city/state/country.");
          }
        } catch {
          setBirthPlaceSuggestError("Could not auto-fill from current location.");
        } finally {
          setBirthPlaceGeoLoading(false);
        }
      },
      () => {
        setBirthPlaceGeoLoading(false);
        setBirthPlaceSuggestError("Please allow location permission to auto-fill birth place.");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 180000 }
    );
  };

  return (
    <section
      id="consultation-intake"
      style={{
        marginTop: 14,
        padding: "14px",
        borderRadius: 12,
        border: "none",
        background: "#fff",
      }}
    >
      {hasExplicitOfferSelection ? (
        <div
          style={{
            marginBottom: 12,
            border: "1px solid #bfdbfe",
            borderRadius: 10,
            background: "linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)",
            padding: "10px 12px",
          }}
        >
          <p style={{ margin: "0 0 4px", color: "#1e3a8a", fontSize: 13, fontWeight: 700 }}>
            Selected package
          </p>
          <p style={{ margin: 0, color: "#1e40af", fontSize: 15, fontWeight: 800 }}>
            {selectedPackageTitle} ({resolvedPriceDisplay})
          </p>
          {selectedQuestion ? (
            <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 13, lineHeight: 1.4 }}>
              Question and $ value: {selectedQuestion} - {resolvedPriceDisplay}
            </p>
          ) : null}
          {selectedFocus || selectedBudget ? (
            <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 13, lineHeight: 1.4 }}>
              {selectedFocus ? `Focus: ${selectedFocus}` : ""}
              {selectedFocus && selectedBudget ? " • " : ""}
              {selectedBudget ? `Budget: ${selectedBudget}` : ""}
            </p>
          ) : null}
          <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.4 }}>
            After payment, share details on WhatsApp with ref: {resolvedPaymentRef}.
          </p>
        </div>
      ) : null}

      <h4 style={{ margin: "6px 0 8px", color: "#0f172a", fontSize: 16 }}>Add Your Birth Details + Question</h4>

      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#334155", fontSize: 13 }}>Full Name</span>
          <input
            id="consultation-full-name"
            ref={fullNameInputRef}
            value={fullName}
            onChange={(event) => {
              fullNameTouchedRef.current = true;
              setFullName(event.target.value);
            }}
            placeholder="Your full name"
            autoComplete="name"
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
          />
          {fullNameAutofillSource ? (
            <span style={{ color: "#0f766e", fontSize: 11 }}>
              Auto-filled from {fullNameAutofillSource}. You can edit it.
            </span>
          ) : null}
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#334155", fontSize: 13 }}>Birth Date *</span>
          <input
            type="date"
            value={birthDate}
            onChange={(event) => setBirthDate(event.target.value)}
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
          />
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#334155", fontSize: 13 }}>Birth Time (if known)</span>
          <input
            type="time"
            value={birthTime}
            onChange={(event) => setBirthTime(event.target.value)}
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
          />
        </label>

        <label style={{ display: "grid", gap: 4, gridColumn: "1 / -1" }}>
          <span style={{ color: "#334155", fontSize: 13 }}>Birth Place *</span>
          <div style={{ position: "relative" }}>
            <input
              value={birthPlace}
              onChange={(event) => setBirthPlace(event.target.value)}
              onFocus={() => {
                if (birthPlaceSuggestions.length || birthPlaceSuggestHasTypedQuery) setBirthPlaceSuggestOpen(true);
              }}
              onBlur={() => {
                window.setTimeout(() => setBirthPlaceSuggestOpen(false), 120);
              }}
              placeholder="City, State, Country"
              autoComplete="off"
              style={{ padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1", width: "100%" }}
            />

            {birthPlaceSuggestOpen && (birthPlaceSuggestLoading || birthPlaceSuggestions.length > 0 || birthPlaceSuggestError || birthPlaceSuggestHasTypedQuery) ? (
              <div
                style={{
                  position: "absolute",
                  zIndex: 20,
                  left: 0,
                  right: 0,
                  top: "calc(100% + 4px)",
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  background: "#ffffff",
                  boxShadow: "0 10px 20px rgba(15, 23, 42, 0.12)",
                  maxHeight: 220,
                  overflowY: "auto",
                }}
              >
                {birthPlaceSuggestLoading ? (
                  <p style={{ margin: 0, padding: "8px 10px", color: "#64748b", fontSize: 12 }}>Loading suggestions...</p>
                ) : birthPlaceSuggestError ? (
                  <p style={{ margin: 0, padding: "8px 10px", color: "#9f1239", fontSize: 12 }}>{birthPlaceSuggestError}</p>
                ) : !birthPlaceSuggestions.length ? (
                  <p style={{ margin: 0, padding: "8px 10px", color: "#64748b", fontSize: 12 }}>No suggestions found. Try city name with country.</p>
                ) : (
                  birthPlaceSuggestions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onMouseDown={(event) => {
                        event.preventDefault();
                        applyBirthPlaceSuggestion(item);
                      }}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        border: "none",
                        borderBottom: "1px solid #e2e8f0",
                        background: "#ffffff",
                        color: "#0f172a",
                        fontSize: 13,
                        padding: "8px 10px",
                        cursor: "pointer",
                      }}
                    >
                      {item}
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={autofillBirthPlaceFromGeo}
              style={{
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#1e3a8a",
                fontWeight: 700,
                borderRadius: 7,
                padding: "6px 9px",
                cursor: "pointer",
                fontSize: 12,
              }}
            >
              {birthPlaceGeoLoading ? "Detecting..." : "Use current location"}
            </button>
            <span style={{ color: "#64748b", fontSize: 11 }}>Auto-suggest powered by existing map/geocoding setup.</span>
          </div>

          {birthPlaceSuggestError ? (
            <span style={{ color: "#9f1239", fontSize: 11 }}>{birthPlaceSuggestError}</span>
          ) : null}
        </label>

        <label style={{ display: "grid", gap: 4, gridColumn: "1 / -1" }}>
          <span style={{ color: "#334155", fontSize: 13 }}>Your Question *</span>
          <p
            style={{
              margin: "0 0 2px",
              color: "#334155",
              fontSize: 12,
              lineHeight: 1.5,
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: "8px 10px",
              whiteSpace: "pre-line",
            }}
          >
            {`Write clearly in 3 points:
1. What is your main concern?
2. What outcome do you want?
3. By when do you want this outcome?`}
          </p>
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={`1. Main concern: (example: career growth)
2. Desired outcome: (example: promotion or better job)
3. Timeline: (example: within 3 months)`}
            rows={4}
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1", resize: "vertical" }}
          />
        </label>
      </div>

      <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button
          type="button"
          onClick={handlePay}
          style={{
            border: "none",
            background: "#1d4ed8",
            color: "#fff",
            fontWeight: 700,
            borderRadius: 8,
            padding: "10px 14px",
            cursor: "pointer",
          }}
        >
          Continue to Secure Checkout ({resolvedPriceDisplay})
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            textDecoration: "none",
            background: "#15803d",
            color: "#fff",
            fontWeight: 700,
            borderRadius: 8,
            padding: "10px 14px",
          }}
        >
          Send Details on WhatsApp
        </a>

        <button
          type="button"
          onClick={copyDetails}
          style={{
            border: "1px solid #cbd5e1",
            background: "#f8fafc",
            color: "#334155",
            fontWeight: 700,
            borderRadius: 8,
            padding: "10px 14px",
            cursor: "pointer",
          }}
        >
          Copy Details
        </button>
      </div>

      {error ? <p style={{ margin: "6px 0 0", color: "#9f1239", fontSize: 12 }}>{error}</p> : null}
    </section>
  );
}
