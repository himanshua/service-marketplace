"use client";

export default function SuggestYourPackageCard() {
  const handleSuggest = () => {
    const composedQuestion =
      "Custom package request: please suggest the best-fit package for my goal, timeline, and budget.";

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
      <div style={{ height: 165, overflow: "hidden" }}>
        <h3 style={{ margin: "0 0 4px", color: "#111827", fontSize: 16 }}>SUGGEST YOUR PACKAGE</h3>
        <p style={{ margin: "0 0 6px", color: "#92400e", fontWeight: 800, fontSize: 13 }}>
          Not sure what to pick?
        </p>
        <p style={{ margin: "0 0 8px", color: "#374151", fontSize: 12, lineHeight: 1.45 }}>
          One-tap smart match for your exact need.
        </p>
        <p style={{ margin: 0, color: "#374151", fontSize: 11, lineHeight: 1.45 }}>
          We will prefill your request and suggest the best package.
        </p>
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
          alignSelf: "flex-start",
        }}
      >
        Choose This Package
      </button>
    </article>
  );
}
