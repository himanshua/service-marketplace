"use client";

import { useEffect, useMemo, useState } from "react";

const DEFAULT_WHATSAPP_BASE_URL = "https://wa.me/919336254564";
const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
const WHATSAPP_BASE_URL = ENV_WHATSAPP_BASE_URL.includes("9336254564")
  ? ENV_WHATSAPP_BASE_URL
  : DEFAULT_WHATSAPP_BASE_URL;

export default function ConsultationIntakeAndPay({ offers }) {
  const [selectedSource, setSelectedSource] = useState(offers?.[0]?.source || "");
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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    const preselectedOffer = params.get("offer") || "";
    if (!preselectedOffer) return;
    const found = offers.find((offer) => offer.source === preselectedOffer);
    if (found) setSelectedSource(found.source);
  }, [offers]);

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
      `Payment Ref: ${paymentRef}`,
      `Source: ${selectedOffer?.source || "homepage_intake"}`,
    ].join("\n");
  }, [selectedOffer, fullName, birthDate, birthTime, birthPlace, question, paymentRef]);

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
      <h3 style={{ margin: "0 0 8px", color: "#7c2d12" }}>Step 1: Choose package + add your details</h3>
      <p style={{ margin: "0 0 10px", color: "#9a3412", fontSize: 14 }}>
        Click one package below. The payment amount updates automatically.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 10,
          marginBottom: 12,
        }}
      >
        {offers.map((offer) => {
          const isSelected = selectedOffer?.source === offer.source;
          return (
            <button
              key={offer.source}
              type="button"
              onClick={() => setSelectedSource(offer.source)}
              style={{
                textAlign: "left",
                border: isSelected ? "2px solid #ea580c" : "1px solid #fed7aa",
                background: isSelected ? "#fff7ed" : "#fff",
                borderRadius: 10,
                padding: "10px",
                cursor: "pointer",
              }}
            >
              <p style={{ margin: "0 0 4px", color: "#7c2d12", fontWeight: 700, fontSize: 14 }}>{offer.title}</p>
              <p style={{ margin: "0 0 6px", color: "#9a3412", fontWeight: 700, fontSize: 14 }}>{offer.price}</p>
              {offer.bestFor ? (
                <p style={{ margin: "0 0 6px", color: "#0f766e", fontWeight: 700, fontSize: 12 }}>
                  Best for: {offer.bestFor}
                </p>
              ) : null}
              <p style={{ margin: 0, color: "#7c2d12", fontSize: 12, whiteSpace: "pre-line", lineHeight: 1.45 }}>
                {offer.detail}
              </p>
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#7c2d12", fontSize: 13 }}>Full Name</span>
          <input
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
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Write your main question clearly"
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
          Step 2: Continue to Secure Checkout ({selectedOffer?.price})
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
