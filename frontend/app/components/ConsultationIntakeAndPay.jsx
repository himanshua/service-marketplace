"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_WHATSAPP_BASE_URL = "https://wa.me/919336254564";
const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
const WHATSAPP_BASE_URL = ENV_WHATSAPP_BASE_URL.includes("9336254564")
  ? ENV_WHATSAPP_BASE_URL
  : DEFAULT_WHATSAPP_BASE_URL;

export default function ConsultationIntakeAndPay({ offers }) {
  const [selectedSource, setSelectedSource] = useState(offers?.[0]?.source || "");
  const [selectionContextSource, setSelectionContextSource] = useState("");
  const [hasExplicitOfferSelection, setHasExplicitOfferSelection] = useState(false);
  const fullNameInputRef = useRef(null);
  const [fullName, setFullName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [question, setQuestion] = useState("");
  const [selectedQuestion, setSelectedQuestion] = useState("");
  const [selectedPriceDisplay, setSelectedPriceDisplay] = useState("");
  const [selectedPriceUsd, setSelectedPriceUsd] = useState(null);
  const [selectedPackageTitleOverride, setSelectedPackageTitleOverride] = useState("");
  const [selectedFocus, setSelectedFocus] = useState("");
  const [selectedBudget, setSelectedBudget] = useState("");
  const [selectedSmartMatch, setSelectedSmartMatch] = useState("");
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
    const selectedSmartMatchParam = params.get("selectedSmartMatch") || "";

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
      selectedBudgetParam ||
      selectedSmartMatchParam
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

    if (selectedSmartMatchParam) {
      setSelectedSmartMatch(selectedSmartMatchParam);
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

  const resolvedPaymentRef = paymentRef || "AT-PENDING";
  const resolvedPriceDisplay = selectedPriceDisplay || selectedOffer?.price || "N/A";
  const resolvedPriceUsd = Number.isFinite(selectedPriceUsd) ? selectedPriceUsd : selectedOffer?.priceUsd || 21;
  const isValid = Boolean(birthDate && birthPlace.trim() && question.trim());
  const hasCustomPackageOverride = Boolean(selectedPackageTitleOverride || selectedFocus || selectedBudget || selectedSmartMatch);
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
      ...(selectedSmartMatch ? [`Selected Smart Match: ${selectedSmartMatch}`] : []),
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
    selectedSmartMatch,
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

  const whatsappHref = `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(
    `Hi, I have filled my consultation details.\n\n${intakeText}`
  )}`;

  const handlePay = () => {
    if (!isValid) {
      setError("Please enter your question, birth date, and birth place before payment.");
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
          {selectedSmartMatch ? (
            <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 13, lineHeight: 1.4 }}>
              Smart Match preference: {selectedSmartMatch}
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
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Your full name"
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
          />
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
          <input
            value={birthPlace}
            onChange={(event) => setBirthPlace(event.target.value)}
            placeholder="City, State, Country"
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
          />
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
