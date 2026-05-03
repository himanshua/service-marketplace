"use client";

import { useState } from "react";

const BUDGET_OPTIONS = [
  { value: "up_to_50", label: "Up to $50", usd: 50 },
  { value: "up_to_120", label: "Up to $120", usd: 120 },
  { value: "above_121", label: "$121+", usd: 121 },
];

const FOCUS_OPTIONS = [
  { value: "career", label: "Career" },
  { value: "love", label: "Love" },
  { value: "marriage", label: "Marriage" },
  { value: "business", label: "Business" },
  { value: "finance", label: "Finance" },
  { value: "health", label: "Health" },
  { value: "family", label: "Family" },
];

function formatUsd(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(value);
}

function formatLocalFromUsd(amountUsd, currency, usdToCurrencyRates) {
  const rate = Number(usdToCurrencyRates?.[currency]);
  if (!Number.isFinite(rate) || rate <= 0) return "";
  const fractionDigits = currency === "JPY" ? 0 : 2;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: fractionDigits,
      minimumFractionDigits: fractionDigits,
    }).format(amountUsd * rate);
  } catch {
    return "";
  }
}

export default function SuggestYourPackageCard({ currency = "USD", usdToCurrencyRates = {} }) {
  const [selectedBudgetKey, setSelectedBudgetKey] = useState("");
  const [selectedFocusKey, setSelectedFocusKey] = useState("");
  const [smartMatchInput, setSmartMatchInput] = useState("");

  const canChoosePackage = Boolean(selectedBudgetKey && selectedFocusKey);

  const budgetLabelWithLocal = (option) => {
    if (!option) return "";
    if (currency === "USD") return option.label;
    const local = formatLocalFromUsd(option.usd, currency, usdToCurrencyRates);
    if (!local) return option.label;
    if (option.value === "above_121") return `${option.label} (~${local}+)`;
    return `${option.label} (~${local})`;
  };

  const handleSuggest = () => {
    if (!canChoosePackage) return;

    const selectedBudget =
      BUDGET_OPTIONS.find((item) => item.value === selectedBudgetKey) ||
      BUDGET_OPTIONS[0];
    const selectedFocus =
      FOCUS_OPTIONS.find((item) => item.value === selectedFocusKey) ||
      FOCUS_OPTIONS[0];

    const selectedPriceUsd = selectedBudget.usd;
    const baseUsdDisplay = formatUsd(selectedPriceUsd);
    const localDisplay = currency === "USD" ? "" : formatLocalFromUsd(selectedPriceUsd, currency, usdToCurrencyRates);
    const selectedPriceDisplay = currency === "USD" || !localDisplay ? baseUsdDisplay : `${baseUsdDisplay} (~${localDisplay})`;
    const selectedBudgetLabel = budgetLabelWithLocal(selectedBudget);
    const selectedPackageTitle = `${selectedFocus.label} in ${selectedPriceUsd}`;

    const composedQuestion = [
      "Custom package request: please suggest the best-fit package for me.",
      `Focus: ${selectedFocus.label}`,
      `Budget: ${selectedBudgetLabel}`,
      `Selected package: ${selectedPackageTitle}`,
      `Selected amount: ${selectedPriceDisplay}`,
      `Smart Match preference: ${smartMatchInput.trim() || "Not provided"}`,
    ].join("\n");

    // Start fresh so previous flow params (like selectedQuestion from most-asked)
    // do not leak into make-your-own selection.
    const params = new URLSearchParams();
    params.set("offer", "home_offer_suggest_package");
    params.set("question", composedQuestion);
    params.set("source", "home_offer_suggest_package");
    params.set("selectedFocus", selectedFocus.label);
    params.set("selectedBudget", selectedBudgetLabel);
    params.set("selectedSmartMatch", smartMatchInput.trim() || "Not provided");
    params.set("selectedPackageTitle", selectedPackageTitle);
    params.set("selectedPriceUsd", String(selectedPriceUsd));
    params.set("selectedPriceDisplay", selectedPriceDisplay);
    window.location.assign(`/?${params.toString()}#consultation-full-name`);
  };

  return (
    <article
      style={{
        background: "#fffbeb",
        border: "2px solid #fcd34d",
        borderRadius: 12,
        padding: 10,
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
          background: "#b45309",
          color: "#fff",
          fontWeight: 800,
          fontSize: 12,
          padding: "4px 8px",
          borderRadius: 999,
        }}
      >
        MAKE YOUR OWN
      </div>
      <div
        style={{
          position: "relative",
          borderRadius: 10,
          overflow: "hidden",
          marginBottom: 10,
          border: "1px solid #fcd34d",
        }}
      >
        <img
          src="/images/Suntarot.jpg"
          alt="Sun tarot image for package recommendation"
          loading="lazy"
          style={{
            width: "100%",
            height: 150,
            objectFit: "contain",
            objectPosition: "center",
            background: "#fff7ed",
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
      <div style={{ minHeight: 165 }}>
        <h3 style={{ margin: "0 0 4px", color: "#111827", fontSize: 16 }}>MAKE YOUR OWN PACKAGE</h3>
        <p style={{ margin: "0 0 6px", color: "#92400e", fontWeight: 800, fontSize: 13 }}>
          Select budget + focus yourself.
        </p>
        <div style={{ display: "grid", gap: 6, gridTemplateColumns: "1fr" }}>
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ color: "#7c2d12", fontWeight: 700, fontSize: 12 }}>Budget</span>
            <select
              value={selectedBudgetKey}
              onChange={(event) => setSelectedBudgetKey(event.target.value)}
              style={{ padding: "7px 8px", borderRadius: 8, border: "1px solid #fcd34d", fontSize: 12 }}
            >
              <option value="" disabled>
                Select budget
              </option>
              {BUDGET_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {budgetLabelWithLocal(option)}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ color: "#7c2d12", fontWeight: 700, fontSize: 12 }}>Focus</span>
            <select
              value={selectedFocusKey}
              onChange={(event) => setSelectedFocusKey(event.target.value)}
              style={{ padding: "7px 8px", borderRadius: 8, border: "1px solid #fcd34d", fontSize: 12 }}
            >
              <option value="" disabled>
                Select focus
              </option>
              {FOCUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <div
            style={{
              marginTop: 2,
              border: "1px dashed #f59e0b",
              borderRadius: 8,
              padding: "7px 8px",
              background: "#fff7ed",
            }}
          >
            <p style={{ margin: "0 0 5px", color: "#9a3412", fontSize: 11, fontWeight: 800 }}>
              SMART MATCH
            </p>
            <p style={{ margin: "0 0 6px", color: "#7c2d12", fontSize: 11, lineHeight: 1.45 }}>
              Tell us your preferred style and we will suggest the best-fit method for you.
            </p>
            <input
              type="text"
              value={smartMatchInput}
              onChange={(event) => setSmartMatchInput(event.target.value)}
              placeholder="Example: suggest Vastu, Chakra balancing, or Western for me"
              style={{ padding: "7px 8px", borderRadius: 8, border: "1px solid #fdba74", fontSize: 12, width: "100%" }}
            />
            <p style={{ margin: "6px 0 0", color: "#9a3412", fontSize: 10 }}>
              Examples: Vastu, Chakra balancing, Western astrology, Tarot, Numerology.
            </p>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={handleSuggest}
        disabled={!canChoosePackage}
        style={{
          border: "none",
          display: "inline-block",
          textDecoration: "none",
          background: canChoosePackage ? "#b45309" : "#cbd5e1",
          color: "#fff",
          fontWeight: 800,
          fontSize: 13,
          padding: "8px 12px",
          borderRadius: 9,
          cursor: canChoosePackage ? "pointer" : "not-allowed",
          alignSelf: "flex-start",
          opacity: canChoosePackage ? 1 : 0.9,
        }}
      >
        Choose This Package
      </button>
    </article>
  );
}
