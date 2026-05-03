"use client";

import { useState } from "react";

export default function FloatingQuickActions({ whatsappHref }) {
  const [closed, setClosed] = useState(false);

  if (closed) return null;

  return (
    <div
      style={{
        position: "fixed",
        right: 26,
        bottom: 12,
        width: "min(250px, calc(100% - 24px))",
        zIndex: 40,
        display: "flex",
        flexDirection: "column",
        gap: 6,
        justifyContent: "stretch",
        background: "rgba(15, 23, 42, 0.88)",
        borderRadius: 12,
        padding: "6px",
        boxShadow: "0 10px 20px rgba(15, 23, 42, 0.26)",
      }}
    >
      <button
        type="button"
        onClick={() => setClosed(true)}
        aria-label="Close quick actions"
        style={{
          alignSelf: "flex-end",
          marginRight: 3,
          width: 22,
          height: 22,
          borderRadius: 999,
          border: "1px solid rgba(148, 163, 184, 0.6)",
          background: "rgba(15, 23, 42, 0.65)",
          color: "#fff",
          fontSize: 12,
          fontWeight: 800,
          lineHeight: 1,
          cursor: "pointer",
        }}
      >
        X
      </button>

      <a
        href="#consultation-full-name"
        style={{
          display: "block",
          textDecoration: "none",
          background: "#2563eb",
          color: "#fff",
          fontWeight: 800,
          fontSize: 13,
          textAlign: "center",
          padding: "8px 10px",
          borderRadius: 8,
        }}
      >
        Book in 60 Seconds
      </a>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: "block",
          textDecoration: "none",
          background: "#0f766e",
          color: "#fff",
          fontWeight: 800,
          fontSize: 13,
          textAlign: "center",
          padding: "8px 10px",
          borderRadius: 8,
        }}
      >
        WhatsApp Instant Help
      </a>
    </div>
  );
}
