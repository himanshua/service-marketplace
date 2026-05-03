"use client";

import { useState } from "react";

const BUDGET_OPTIONS = [
  { value: "not_sure", label: "Not sure", usd: 21 },
  { value: "up_to_50", label: "Up to $50", usd: 50 },
  { value: "up_to_120", label: "Up to $120", usd: 120 },
];

const FOCUS_OPTIONS = [
  { value: "career", label: "Career" },
  { value: "love", label: "Love" },
  { value: "marriage", label: "Marriage" },
  { value: "business", label: "Business" },
  { value: "finance", label: "Finance" },
  { value: "health", label: "Health" },
  { value: "family", label: "Family" },
  { value: "not_sure", label: "Not sure" },
];

function formatUsd(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(value);
}

export default function SuggestYourPackageCard() {
  const [selectedBudgetKey, setSelectedBudgetKey] = useState("");
  const [selectedFocusKey, setSelectedFocusKey] = useState("");
  const [extraInput, setExtraInput] = useState("");

  const canChoosePackage = Boolean(selectedBudgetKey && selectedFocusKey);

  const handleSuggest = () => {
    if (!canChoosePackage) return;

    const selectedBudget =
      BUDGET_OPTIONS.find((item) => item.value === selectedBudgetKey) ||
      BUDGET_OPTIONS[0];
    const selectedFocus =
      FOCUS_OPTIONS.find((item) => item.value === selectedFocusKey) ||
      FOCUS_OPTIONS[0];

    const selectedPriceUsd = selectedBudget.usd;
    const selectedPriceDisplay = formatUsd(selectedPriceUsd);
    const selectedPackageTitle = `${selectedFocus.label} in ${selectedPriceUsd}`;

    const composedQuestion = [
      "Custom package request: please suggest the best-fit package for me.",
      `Focus: ${selectedFocus.label}`,
      `Budget: ${selectedBudget.label}`,
      `Selected package: ${selectedPackageTitle}`,
      `Selected amount: ${selectedPriceDisplay}`,
      `Additional details: ${extraInput.trim() || "Not provided"}`,
    ].join("\n");

    const params = new URLSearchParams(window.location.search || "");
    params.set("offer", "home_offer_suggest_package");
    params.set("question", composedQuestion);
    params.set("source", "home_offer_suggest_package");
    params.set("selectedFocus", selectedFocus.label);
    params.set("selectedBudget", selectedBudget.label);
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
        SMART MATCH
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
          Quick custom setup.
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
                  {option.label}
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
          <input
            type="text"
            value={extraInput}
            onChange={(event) => setExtraInput(event.target.value)}
            placeholder="Any extra detail (optional)"
            style={{ padding: "7px 8px", borderRadius: 8, border: "1px solid #fcd34d", fontSize: 12 }}
          />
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
