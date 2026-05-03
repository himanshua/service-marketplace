"use client";

import { useEffect } from "react";

export default function ServicesError({ error, reset }) {
  useEffect(() => {
    console.error("Services route error:", error);
  }, [error]);

  return (
    <main style={{ maxWidth: 820, margin: "40px auto", padding: 20 }}>
      <h1 style={{ marginBottom: 12 }}>Services temporarily unavailable</h1>
      <p style={{ color: "#334155", marginBottom: 16 }}>
        Something went wrong while loading services. Please retry.
      </p>
      <button
        onClick={() => reset()}
        style={{
          background: "#0b74de",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          padding: "10px 14px",
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        Try again
      </button>
    </main>
  );
}
