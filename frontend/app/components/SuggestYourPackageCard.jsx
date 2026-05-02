"use client";

import { useMemo, useState } from "react";

const BUDGET_OPTIONS = [
  { value: "21_50", label: "$21 to $50" },
  { value: "51_100", label: "$51 to $100" },
  { value: "101_200", label: "$101 to $200" },
  { value: "201_plus", label: "$201+" },
  { value: "not_sure", label: "Not sure yet" },
];

const METHOD_OPTIONS = [
  { value: "not_sure", label: "Not sure yet" },
  { value: "tarot", label: "Tarot" },
  { value: "kp_numerology", label: "KP Horary + Numerology" },
  { value: "vedic", label: "Vedic Astrology" },
  { value: "blend", label: "Blend of all methods" },
];

export default function SuggestYourPackageCard() {
  const [budget, setBudget] = useState("21_50");
  const [requestText, setRequestText] = useState("");
  const [method, setMethod] = useState("not_sure");
  const [note, setNote] = useState("");

  const budgetLabel = useMemo(
    () => BUDGET_OPTIONS.find((item) => item.value === budget)?.label || "Not sure yet",
    [budget]
  );

  const methodLabel = useMemo(
    () => METHOD_OPTIONS.find((item) => item.value === method)?.label || "Not sure yet",
    [method]
  );

  const handleSuggest = () => {
    const composedQuestion = [
      `Custom package request: ${requestText.trim() || "Not provided"}`,
      `Budget: ${budgetLabel}`,
      `Preferred method: ${methodLabel}`,
      `Extra note: ${note.trim() || "Not provided"}`,
      "Please suggest the best package for me.",
    ].join("\n");

    const params = new URLSearchParams(window.location.search || "");
    params.set("question", composedQuestion);
    params.set("source", "home_offer_suggest_package");
    window.location.assign(`/?${params.toString()}#consultation-full-name`);
  };

  return (
    <article
      style={{
        background: "#fffbeb",
        border: "2px solid #fcd34d",
        borderRadius: 12,
        padding: 10,
        boxShadow: "0 10px 28px rgba(15, 23, 42, 0.10)",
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
      <h3 style={{ margin: "0 0 4px", color: "#111827", fontSize: 16 }}>SUGGEST YOUR PACKAGE</h3>
      <p style={{ margin: "0 0 6px", color: "#92400e", fontWeight: 800, fontSize: 13 }}>
        Not sure what to pick?
      </p>
      <p style={{ margin: "0 0 10px", color: "#374151", fontSize: 12, lineHeight: 1.45 }}>
        Share your concern and budget for an instant recommendation.
      </p>
      <div style={{ display: "grid", gap: 7, marginBottom: 10, flexGrow: 1 }}>
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#92400e", fontSize: 12, fontWeight: 700 }}>Your budget</span>
          <select
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
            style={{ padding: "9px", borderRadius: 8, border: "1px solid #fcd34d" }}
          >
            {BUDGET_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#92400e", fontSize: 12, fontWeight: 700 }}>What package/forecast do you want?</span>
          <textarea
            rows={2}
            value={requestText}
            onChange={(event) => setRequestText(event.target.value)}
            placeholder="Example: 12-month business forecast with monthly guidance"
            style={{ padding: "9px", borderRadius: 8, border: "1px solid #fcd34d", resize: "vertical" }}
          />
        </label>
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#92400e", fontSize: 12, fontWeight: 700 }}>Preferred method (optional)</span>
          <select
            value={method}
            onChange={(event) => setMethod(event.target.value)}
            style={{ padding: "9px", borderRadius: 8, border: "1px solid #fcd34d" }}
          >
            {METHOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "#92400e", fontSize: 12, fontWeight: 700 }}>Custom note (optional)</span>
          <textarea
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Any context to help us suggest the best package"
            style={{ padding: "9px", borderRadius: 8, border: "1px solid #fcd34d", resize: "vertical" }}
          />
        </label>
      </div>
      <button
        type="button"
        onClick={handleSuggest}
        style={{
          border: "none",
          display: "inline-block",
          textDecoration: "none",
          background: "#b45309",
          color: "#fff",
          fontWeight: 800,
          fontSize: 13,
          padding: "8px 12px",
          borderRadius: 9,
          cursor: "pointer",
          marginTop: "auto",
          alignSelf: "flex-start",
        }}
      >
        Suggest My Package
      </button>
    </article>
  );
}
