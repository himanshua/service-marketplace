"use client";

import { useMemo, useState } from "react";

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

  const upiAmountInr = Math.round((selectedOffer?.priceUsd || 21) * 83);
  const upiHref = `/pay/upi?amount=${upiAmountInr}&note=${encodeURIComponent(
    `${selectedOffer?.title || "Consultation"} | ${paymentRef}`
  )}&ref=${encodeURIComponent(paymentRef)}`;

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
      style={{
        marginTop: 14,
        padding: "14px",
        borderRadius: 12,
        border: "1px solid #fdba74",
        background: "#fff",
      }}
    >
      <h3 style={{ margin: "0 0 8px", color: "#7c2d12" }}>Step 1: Add your question and birth details</h3>
      <p style={{ margin: "0 0 10px", color: "#9a3412", fontSize: 14 }}>
        Fill details first. Then go to payment.
      </p>

      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#7c2d12", fontSize: 13 }}>Select Reading</span>
          <select
            value={selectedSource}
            onChange={(event) => setSelectedSource(event.target.value)}
            style={{ padding: "10px", borderRadius: 8, border: "1px solid #d6b086" }}
          >
            {offers.map((offer) => (
              <option key={offer.source} value={offer.source}>
                {offer.title} - {offer.price}
              </option>
            ))}
          </select>
        </label>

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
          Step 2: Pay with PayPal ({selectedOffer?.price})
        </button>

        <a
          href={upiHref}
          style={{
            textDecoration: "none",
            background: "#7c3aed",
            color: "#fff",
            fontWeight: 700,
            borderRadius: 8,
            padding: "10px 14px",
          }}
        >
          India UPI Option (~INR {upiAmountInr})
        </a>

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
        Primary payment is PayPal for global users. If you are in India, you can use the UPI option. After payment, share details on WhatsApp with ref: {paymentRef}.
      </p>
      {error ? <p style={{ margin: "6px 0 0", color: "#9f1239", fontSize: 12 }}>{error}</p> : null}
    </section>
  );
}
