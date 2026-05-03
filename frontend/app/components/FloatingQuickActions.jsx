"use client";

import { useEffect, useState } from "react";

export default function FloatingQuickActions({ whatsappHref }) {
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [hidden, setHidden] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (secondsLeft !== 0) return;
    setHidden(true);
    const restartTimer = window.setTimeout(() => {
      setSecondsLeft(60);
      setHidden(false);
    }, 60000);
    return () => window.clearTimeout(restartTimer);
  }, [secondsLeft]);

  if (hidden) return null;

  if (isCollapsed) {
    return (
      <button
        type="button"
        onClick={() => setIsCollapsed(false)}
        aria-label="Show booking actions"
        style={{
          position: "fixed",
          right: 34,
          bottom: 12,
          border: "1px solid rgba(148, 163, 184, 0.75)",
          background: "#0f172a",
          color: "#fff",
          borderRadius: "999px 0 0 999px",
          padding: "9px 13px",
          fontSize: 12,
          fontWeight: 800,
          cursor: "pointer",
          zIndex: 40,
          boxShadow: "0 10px 20px rgba(15, 23, 42, 0.26)",
        }}
      >
        Book
      </button>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        right: 34,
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
        onClick={() => setIsCollapsed(true)}
        aria-label="Hide quick actions"
        style={{
          alignSelf: "flex-end",
          marginRight: 3,
          minWidth: 48,
          height: 22,
          borderRadius: 999,
          border: "1px solid rgba(148, 163, 184, 0.6)",
          background: "rgba(15, 23, 42, 0.65)",
          color: "#fff",
          fontSize: 11,
          fontWeight: 800,
          lineHeight: 1,
          cursor: "pointer",
        }}
      >
        Hide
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
        Book in {secondsLeft} Seconds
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
