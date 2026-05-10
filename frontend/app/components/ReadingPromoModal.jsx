"use client";

import { useEffect, useMemo, useState } from "react";

const AUTO_HIDE_MS = 60000;

export default function ReadingPromoModal({
  storageKey = "at_reading_promo_hidden",
  imageSrc = "/images/womanreading.jpg",
  readingHref = "/online-astrology-consultation",
  offerHeadline = "Get your first reading at $5",
  persistHideInSession = false,
  chatCheckoutHref = "",
  callCheckoutHref = "",
  chatLabel = "Chat",
  callLabel = "Call",
}) {
  const [isVisible, setIsVisible] = useState(true);

  const key = useMemo(() => storageKey || "at_reading_promo_hidden", [storageKey]);

  const closeModal = () => {
    setIsVisible(false);
    if (persistHideInSession) {
      try {
        sessionStorage.setItem(key, "1");
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    if (!persistHideInSession) {
      setIsVisible(true);
      return;
    }

    try {
      const hidden = sessionStorage.getItem(key) === "1";
      setIsVisible(!hidden);
    } catch {
      setIsVisible(true);
    }
  }, [key, persistHideInSession]);

  useEffect(() => {
    if (!isVisible) return undefined;
    const timer = window.setTimeout(() => closeModal(), AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Special reading offer"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 12000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 12,
        background: "rgba(10, 18, 34, 0.62)",
      }}
    >
      <div
        style={{
          width: "min(520px, 100%)",
          background: "#1f2740",
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid rgba(255, 255, 255, 0.2)",
          boxShadow: "0 26px 64px rgba(15, 23, 42, 0.45)",
          position: "relative",
        }}
      >
        <button
          type="button"
          onClick={closeModal}
          aria-label="Close"
          style={{
            position: "absolute",
            top: 10,
            right: 10,
            width: 34,
            height: 34,
            borderRadius: 999,
            border: "1px solid rgba(255, 255, 255, 0.35)",
            background: "rgba(12, 19, 33, 0.62)",
            color: "#fff",
            fontSize: 20,
            lineHeight: 1,
            cursor: "pointer",
          }}
        >
          ×
        </button>

        <img
          src={imageSrc}
          alt="Woman smiling with mobile for astrology reading offer"
          loading="eager"
          style={{
            width: "100%",
            height: "auto",
            maxHeight: 320,
            objectFit: "cover",
            display: "block",
          }}
        />

        <div style={{ padding: "16px 16px 14px" }}>
          <p
            style={{
              margin: "0 0 8px",
              color: "#f8fafc",
              fontSize: 32,
              lineHeight: 1.18,
              fontWeight: 700,
              textAlign: "center",
            }}
          >
            {offerHeadline}
          </p>

          <p
            style={{
              margin: "0 0 12px",
              color: "#dbeafe",
              fontSize: 12,
              textAlign: "center",
            }}
          >
            Auto-hides in 60 seconds
          </p>

          {chatCheckoutHref || callCheckoutHref ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {chatCheckoutHref ? (
                <a
                  href={chatCheckoutHref}
                  onClick={closeModal}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    textDecoration: "none",
                    background: "#25D366",
                    color: "#ffffff",
                    borderRadius: 999,
                    fontWeight: 800,
                    fontSize: 18,
                    padding: "14px 14px",
                  }}
                >
                  {chatLabel}
                </a>
              ) : null}
              {callCheckoutHref ? (
                <a
                  href={callCheckoutHref}
                  onClick={closeModal}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    textDecoration: "none",
                    background: "#1d4ed8",
                    color: "#ffffff",
                    borderRadius: 999,
                    fontWeight: 800,
                    fontSize: 18,
                    padding: "14px 14px",
                  }}
                >
                  {callLabel}
                </a>
              ) : null}
            </div>
          ) : (
            <a
              href={readingHref}
              onClick={closeModal}
              style={{
                display: "block",
                textAlign: "center",
                textDecoration: "none",
                background: "#f5f5e8",
                color: "#1f2740",
                borderRadius: 999,
                fontWeight: 800,
                fontSize: 18,
                padding: "14px 14px",
              }}
            >
              Redeem Now
            </a>
          )}

          <button
            type="button"
            onClick={closeModal}
            style={{
              marginTop: 10,
              width: "100%",
              borderRadius: 10,
              border: "1px solid rgba(255, 255, 255, 0.4)",
              background: "transparent",
              color: "#e2e8f0",
              padding: "10px 12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Hide
          </button>
        </div>
      </div>
    </div>
  );
}