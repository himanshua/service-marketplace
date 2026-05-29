"use client";

import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";

export default function HeroWelcomeChip() {
  const [label, setLabel] = useState("Welcome");

  useEffect(() => {
    const token = window.localStorage.getItem("token");
    if (!token) return;

    let cancelled = false;

    fetch(`${API}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.resolve(null)))
      .then((data) => {
        if (cancelled) return;
        const name = String(data?.user?.name || "").trim();
        if (name) {
          setLabel(`Welcome back, ${name}`);
        } else {
          setLabel("Welcome");
        }
      })
      .catch(() => {
        if (!cancelled) setLabel("Welcome");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 10px",
        borderRadius: 999,
        border: "1px solid #bde6ca",
        background: "linear-gradient(180deg, #effaf2 0%, #e4f6ea 100%)",
        color: "#14532d",
        fontSize: 12,
        fontWeight: 700,
        lineHeight: 1,
        maxWidth: "100%",
        whiteSpace: "nowrap",
      }}
      title={label}
    >
      {label}
    </span>
  );
}
