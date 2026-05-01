"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_WHATSAPP_BASE_URL = "https://wa.me/919336254564";
const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
const WHATSAPP_BASE_URL = ENV_WHATSAPP_BASE_URL.includes("9336254564")
  ? ENV_WHATSAPP_BASE_URL
  : DEFAULT_WHATSAPP_BASE_URL;

export default function ConsultationIntakeAndPay({ offers }) {
  const offerThemeBySource = {
    home_offer_quick_reading: {
      accent: "#be185d",
      soft: "#fff0f6",
      border: "#f9a8d4",
      badge: "#be185d",
    },
    home_offer_career_money: {
      accent: "#1d4ed8",
      soft: "#eff6ff",
      border: "#93c5fd",
      badge: "#1d4ed8",
    },
    home_offer_marriage_timing: {
      accent: "#0f766e",
      soft: "#ecfeff",
      border: "#67e8f9",
      badge: "#0f766e",
    },
  };

  const [selectedSource, setSelectedSource] = useState(offers?.[0]?.source || "");
  const [budgetRange, setBudgetRange] = useState("not_sure");
  const [needType, setNeedType] = useState("not_sure");
  const [trustedStyle, setTrustedStyle] = useState("not_sure");
  const [customNeed, setCustomNeed] = useState("");
  const fullNameInputRef = useRef(null);
  const [fullName, setFullName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");

  const selectedOffer = useMemo(
    () => offers.find((offer) => offer.source === selectedSource) || offers[0],
    [offers, selectedSource]
  );

  const suggestedSource = useMemo(() => {
    if (trustedStyle === "tarot") return "home_offer_quick_reading";
    if (trustedStyle === "kp_numerology") return "home_offer_career_money";
    if (trustedStyle === "vedic") return "home_offer_marriage_timing";

    if (needType === "love") return "home_offer_quick_reading";
    if (needType === "career" || needType === "money") return "home_offer_career_money";
    if (needType === "life_path") return "home_offer_marriage_timing";

    if (budgetRange === "low") return "home_offer_quick_reading";
    if (budgetRange === "mid") return "home_offer_career_money";
    if (budgetRange === "high") return "home_offer_marriage_timing";

    return "";
  }, [trustedStyle, needType, budgetRange]);

  const suggestedOffer = useMemo(
    () => offers.find((offer) => offer.source === suggestedSource) || null,
    [offers, suggestedSource]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    const preselectedOffer = params.get("offer") || "";
    if (!preselectedOffer) return;
    const found = offers.find((offer) => offer.source === preselectedOffer);
    if (found) setSelectedSource(found.source);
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

  const paymentRef = useMemo(() => `AT-${Date.now()}`, [selectedSource]);
  const isValid = Boolean(birthDate && birthPlace.trim() && question.trim());

  const intakeText = useMemo(() => {
    return [
      "Consultation Intake",
      `Offer: ${selectedOffer?.title || "N/A"}`,
      `Price: ${selectedOffer?.price || "N/A"}`,
      `Name: ${fullName || "Not provided"}`,
      `Birth Date: ${birthDate || "Not provided"}`,
      `Birth Time: ${birthTime || "Not provided"}`,
      `Birth Place: ${birthPlace || "Not provided"}`,
      `Question: ${question || "Not provided"}`,
      `Budget Range: ${budgetRange}`,
      `Need Type: ${needType}`,
      `Trusted Style: ${trustedStyle}`,
      `Custom Need: ${customNeed || "Not provided"}`,
      `Payment Ref: ${paymentRef}`,
      `Source: ${selectedOffer?.source || "homepage_intake"}`,
    ].join("\n");
  }, [selectedOffer, fullName, birthDate, birthTime, birthPlace, question, budgetRange, needType, trustedStyle, customNeed, paymentRef]);

  const checkoutHref = `/pay/checkout?amount=${selectedOffer?.priceUsd || 21}&ref=${encodeURIComponent(
    paymentRef
  )}&source=${encodeURIComponent(selectedOffer?.source || "homepage_intake")}&title=${encodeURIComponent(
    selectedOffer?.title || "Consultation"
  )}&display=${encodeURIComponent(selectedOffer?.price || "$21")}&name=${encodeURIComponent(fullName || "")}`;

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
        border: "1px solid #fdba74",
        background: "#fff",
      }}
    >
      <h3 style={{ margin: "0 0 8px", color: "#7c2d12" }}>Step 1: Select One Package</h3>
      <p style={{ margin: "0 0 10px", color: "#9a3412", fontSize: 14 }}>
        Pick one of 3 packages below first. This section uses full-width package cards so selection is clear.
      </p>

      <div
        style={{
          marginBottom: 12,
          border: "2px solid #fb923c",
          borderRadius: 10,
          background: "linear-gradient(135deg, #fff 0%, #fff7ed 100%)",
          padding: "8px 10px",
        }}
      >
        <p style={{ margin: 0, color: "#9a3412", fontSize: 13, fontWeight: 800 }}>
          Clearly choose one package now. Or Make Your Own in the next section.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 10,
          marginBottom: 12,
        }}
      >
        {offers.map((offer) => {
          const theme = offerThemeBySource[offer.source] || {
            accent: "#7c2d12",
            soft: "#fff",
            border: "#fed7aa",
            badge: "#7c2d12",
          };
          const isSelected = selectedOffer?.source === offer.source;
          return (
            <button
              key={offer.source}
              type="button"
              onClick={() => setSelectedSource(offer.source)}
              style={{
                textAlign: "left",
                border: isSelected ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
                background: isSelected ? theme.soft : "#fff",
                borderRadius: 10,
                padding: "10px",
                cursor: "pointer",
                boxShadow: isSelected ? "0 8px 20px rgba(15, 23, 42, 0.14)" : "none",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  marginBottom: 6,
                  background: theme.badge,
                  color: "#fff",
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "3px 7px",
                  borderRadius: 999,
                }}
              >
                {isSelected ? "SELECTED PACKAGE" : "PACKAGE OPTION"}
              </span>
              <p style={{ margin: "0 0 4px", color: "#111827", fontWeight: 800, fontSize: 14 }}>{offer.title}</p>
              <p style={{ margin: "0 0 6px", color: theme.accent, fontWeight: 800, fontSize: 14 }}>{offer.price}</p>
              {offer.bestFor ? (
                <p style={{ margin: "0 0 6px", color: "#0f766e", fontWeight: 700, fontSize: 12 }}>
                  Best for: {offer.bestFor}
                </p>
              ) : null}
              <p style={{ margin: 0, color: "#374151", fontSize: 12, whiteSpace: "pre-line", lineHeight: 1.45 }}>
                {offer.detail}
              </p>
            </button>
          );
        })}
      </div>

      <div
        style={{
          marginBottom: 12,
          border: "1px solid #fed7aa",
          borderRadius: 10,
          background: "#fff7ed",
          padding: 10,
        }}
      >
        <p style={{ margin: "0 0 8px", color: "#7c2d12", fontWeight: 800 }}>
          Or Make Your Own (Optional)
        </p>
        <p style={{ margin: "0 0 8px", color: "#9a3412", fontSize: 13 }}>
          Share your budget and need. We will suggest the best package, then you can apply it instantly.
        </p>
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ color: "#7c2d12", fontSize: 13 }}>Your budget</span>
            <select
              value={budgetRange}
              onChange={(event) => setBudgetRange(event.target.value)}
              style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086" }}
            >
              <option value="not_sure">Not sure yet</option>
              <option value="low">Up to $25</option>
              <option value="mid">$26 to $60</option>
              <option value="high">$61 to $120</option>
            </select>
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ color: "#7c2d12", fontSize: 13 }}>What do you need help with?</span>
            <select
              value={needType}
              onChange={(event) => setNeedType(event.target.value)}
              style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086" }}
            >
              <option value="not_sure">Not sure yet</option>
              <option value="love">Love / Relationship</option>
              <option value="career">Career</option>
              <option value="money">Finance / Money</option>
              <option value="life_path">Success / Life Path</option>
              <option value="travel">Travel / Foreign settlement</option>
            </select>
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ color: "#7c2d12", fontSize: 13 }}>Choose what you trust most</span>
            <select
              value={trustedStyle}
              onChange={(event) => setTrustedStyle(event.target.value)}
              style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086" }}
            >
              <option value="not_sure">Not sure yet</option>
              <option value="tarot">Tarot</option>
              <option value="kp_numerology">KP Horary + Numerology</option>
              <option value="vedic">Vedic Astrology</option>
              <option value="blend">Blend of all methods</option>
            </select>
          </label>
        </div>

        <label style={{ display: "grid", gap: 4, marginTop: 8 }}>
          <span style={{ color: "#7c2d12", fontSize: 13 }}>Custom note (optional)</span>
          <textarea
            value={customNeed}
            onChange={(event) => setCustomNeed(event.target.value)}
            placeholder="Type your exact need, expectations, or deadline"
            rows={2}
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086", resize: "vertical" }}
          />
        </label>

        {suggestedOffer ? (
          <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <p style={{ margin: 0, color: "#7c2d12", fontSize: 13 }}>
              Suggested package: <strong>{suggestedOffer.title}</strong> ({suggestedOffer.price})
            </p>
            <button
              type="button"
              onClick={() => setSelectedSource(suggestedOffer.source)}
              style={{
                border: "1px solid #c87f33",
                background: "#fff",
                color: "#7c2d12",
                fontWeight: 700,
                borderRadius: 8,
                padding: "7px 10px",
                cursor: "pointer",
              }}
            >
              Apply suggestion
            </button>
          </div>
        ) : null}
      </div>

      <h4 style={{ margin: "6px 0 8px", color: "#7c2d12", fontSize: 16 }}>Step 2: Add Your Birth Details + Question</h4>

      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#7c2d12", fontSize: 13 }}>Full Name</span>
          <input
            id="consultation-full-name"
            ref={fullNameInputRef}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Your full name"
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086" }}
          />
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#7c2d12", fontSize: 13 }}>Birth Date *</span>
          <input
            type="date"
            value={birthDate}
            onChange={(event) => setBirthDate(event.target.value)}
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086" }}
          />
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#7c2d12", fontSize: 13 }}>Birth Time (if known)</span>
          <input
            type="time"
            value={birthTime}
            onChange={(event) => setBirthTime(event.target.value)}
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086" }}
          />
        </label>

        <label style={{ display: "grid", gap: 4, gridColumn: "1 / -1" }}>
          <span style={{ color: "#7c2d12", fontSize: 13 }}>Birth Place *</span>
          <input
            value={birthPlace}
            onChange={(event) => setBirthPlace(event.target.value)}
            placeholder="City, State, Country"
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086" }}
          />
        </label>

        <label style={{ display: "grid", gap: 4, gridColumn: "1 / -1" }}>
          <span style={{ color: "#7c2d12", fontSize: 13 }}>Your Question *</span>
          <p
            style={{
              margin: "0 0 2px",
              color: "#9a3412",
              fontSize: 12,
              lineHeight: 1.5,
              background: "#fff7ed",
              border: "1px solid #fed7aa",
              borderRadius: 8,
              padding: "8px 10px",
              whiteSpace: "pre-line",
            }}
          >
            {`Write clearly in 3 steps:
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
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086", resize: "vertical" }}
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
          Step 3: Continue to Secure Checkout ({selectedOffer?.price})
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
            border: "1px solid #c87f33",
            background: "#fff7ed",
            color: "#7c2d12",
            fontWeight: 700,
            borderRadius: 8,
            padding: "10px 14px",
            cursor: "pointer",
          }}
        >
          Copy Details
        </button>
      </div>

      <p style={{ margin: "10px 0 0", color: "#7c2d12", fontSize: 12 }}>
        Selected package: {selectedOffer?.title} - {selectedOffer?.price}. After payment, share details on WhatsApp with ref: {paymentRef}.
      </p>
      {error ? <p style={{ margin: "6px 0 0", color: "#9f1239", fontSize: 12 }}>{error}</p> : null}
    </section>
  );
}
