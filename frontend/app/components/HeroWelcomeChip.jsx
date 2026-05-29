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
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        flex: "1 1 100%",
        gap: 6,
        padding: "0 24px",
        minHeight: "118px",
        borderRadius: 16,
        border: "1px solid #bde6ca",
        background: "linear-gradient(180deg, #ecfaef 0%, #e0f6e7 100%)",
        color: "#14532d",
        fontSize: "clamp(30px, 4.2vw, 44px)",
        fontWeight: 700,
        lineHeight: 1.15,
        boxShadow: "0 8px 20px rgba(29, 191, 115, 0.14)",
      }}
      title={label}
    >
      {label}
    </div>
  );
}
