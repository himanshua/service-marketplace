"use client";

import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";
const HERO_WELCOME_SEEN_KEY = "hero_welcome_seen";
const HERO_WELCOME_NAME_KEY = "hero_welcome_name";

export default function HeroWelcomeChip() {
  const [label, setLabel] = useState("Welcome");

  useEffect(() => {
    const hasSeen = window.localStorage.getItem(HERO_WELCOME_SEEN_KEY) === "1";
    const cachedName = String(window.localStorage.getItem(HERO_WELCOME_NAME_KEY) || "").trim();

    if (cachedName) {
      setLabel(`Welcome back, ${cachedName}`);
    } else if (hasSeen) {
      setLabel("Welcome back");
    } else {
      setLabel("Welcome");
    }

    window.localStorage.setItem(HERO_WELCOME_SEEN_KEY, "1");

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
          window.localStorage.setItem(HERO_WELCOME_NAME_KEY, name);
          setLabel(`Welcome back, ${name}`);
        } else {
          setLabel("Welcome back");
        }
      })
      .catch(() => {
        if (!cancelled) {
          const fallbackName = String(window.localStorage.getItem(HERO_WELCOME_NAME_KEY) || "").trim();
          setLabel(fallbackName ? `Welcome back, ${fallbackName}` : "Welcome back");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      className="hero-welcome-chip"
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        flex: "1 1 100%",
        gap: 6,
        padding: "0 18px",
        minHeight: "58px",
        borderRadius: 16,
        border: "none",
        background: "#e8f4dc",
        color: "#000000",
        fontSize: "clamp(22px, 3vw, 32px)",
        fontWeight: 700,
        lineHeight: 1.05,
        boxShadow: "none",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
      title={label}
    >
      {label}
    </div>
  );
}
