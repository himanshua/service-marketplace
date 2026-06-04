"use client";

import { useEffect, useState } from "react";

const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";

function sanitizePostPayTarget(rawTarget) {
  const value = String(rawTarget || "").trim();
  if (!value) return "";
  if (value === "tel:+919336254564") return value;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const isAheadterraHost = host === "aheadterra.com" || host === "www.aheadterra.com" || host.endsWith(".aheadterra.com");
    const isLocalHost = host === "localhost" || host === "127.0.0.1";

    if (isAheadterraHost && url.protocol === "https:") {
      return value;
    }

    if (isLocalHost && (url.protocol === "http:" || url.protocol === "https:")) {
      return value;
    }

    if (url.protocol !== "https:") return "";

    const envBaseValue = String(ENV_WHATSAPP_BASE_URL || "").trim();
    if (envBaseValue) {
      try {
        const envBase = new URL(envBaseValue);
        if (
          envBase.protocol === "https:" &&
          url.origin === envBase.origin &&
          url.pathname.startsWith(envBase.pathname)
        ) {
          return value;
        }
      } catch {
        // Ignore malformed env URL and continue with static allowlist.
      }
    }

    if (host === "wa.me") {
      const path = url.pathname.replace(/\/+$/, "");
      if (path === "/919336254564" || path === "/+919336254564") return value;
    }

    if (host === "api.whatsapp.com" || host === "web.whatsapp.com" || host === "www.whatsapp.com") {
      const phone = (url.searchParams.get("phone") || "").replace(/\D/g, "");
      if (phone === "919336254564") return value;
    }
  } catch {
    return "";
  }
  return "";
}

export default function PaymentSuccessPage() {
  const [ref, setRef] = useState("AT-UNKNOWN");
  const [source, setSource] = useState("homepage_intake");
  const [postPayTarget, setPostPayTarget] = useState("");
  const [gateway, setGateway] = useState("");
  const [gatewayOrderId, setGatewayOrderId] = useState("");
  const [gatewayCaptureId, setGatewayCaptureId] = useState("");
  const [gatewayPaymentId, setGatewayPaymentId] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    setRef(params.get("ref") || "AT-UNKNOWN");
    setSource(params.get("source") || "homepage_intake");
    setPostPayTarget(sanitizePostPayTarget(params.get("next")));
    setGateway(params.get("gateway") || "");
    setGatewayOrderId(params.get("gatewayOrderId") || "");
    setGatewayCaptureId(params.get("gatewayCaptureId") || "");
    setGatewayPaymentId(params.get("gatewayPaymentId") || "");
  }, []);

  useEffect(() => {
    if (!postPayTarget) return undefined;
    const timer = window.setTimeout(() => {
      window.location.assign(postPayTarget);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [postPayTarget]);

  const defaultWhatsAppHref = `https://wa.me/919336254564?text=${encodeURIComponent(`Hi, payment done. Ref: ${ref}. Please continue my consultation.`)}`;
  const continueHref = postPayTarget || defaultWhatsAppHref;
  const continueLabel = postPayTarget === "tel:+919336254564" ? "Continue to Call" : "Continue to Chat";

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(180deg, #ecfeff 0%, #f0fdf4 100%)",
        padding: 20,
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 640,
          background: "#ffffff",
          border: "1px solid #bbf7d0",
          borderRadius: 14,
          padding: 20,
          textAlign: "center",
        }}
      >
        <div
          style={{
            margin: "0 0 10px",
            border: "1px solid #bbf7d0",
            background: "#f0fdf4",
            borderRadius: 999,
            padding: "8px 10px",
            overflow: "hidden",
            whiteSpace: "nowrap",
          }}
        >
          <div
            style={{
              display: "inline-block",
              color: "#166534",
              fontWeight: 800,
              fontSize: 12,
              animation: "successTrustTicker 24s linear infinite",
            }}
          >
            Industry-standard trust: gateway IDs + unique reference ID + email receipts + clear policy links.
          </div>
        </div>
        <h1 style={{ margin: "0 0 8px", color: "#166534" }}>Payment Received</h1>
        <p style={{ margin: "0 0 10px", color: "#14532d" }}>
          Thank you. Your payment was completed successfully.
        </p>
        <p style={{ margin: "0 0 12px", color: "#166534", fontSize: 14 }}>
          Ref: {ref} | Source: {source}
        </p>
        <div
          style={{
            margin: "0 0 12px",
            textAlign: "left",
            border: "1px solid #bbf7d0",
            background: "#f0fdf4",
            borderRadius: 10,
            padding: "10px 12px",
          }}
        >
          <p style={{ margin: "0 0 6px", color: "#166534", fontWeight: 800, fontSize: 14 }}>
            Industry-standard payment record
          </p>
          <p style={{ margin: "0 0 4px", color: "#14532d", fontSize: 13 }}>
            Internal Reference ID: {ref}
          </p>
          {gateway ? (
            <p style={{ margin: "0 0 4px", color: "#14532d", fontSize: 13 }}>
              Gateway: {gateway.toUpperCase()}
            </p>
          ) : null}
          {gatewayOrderId ? (
            <p style={{ margin: "0 0 4px", color: "#14532d", fontSize: 13 }}>
              Gateway Order ID: {gatewayOrderId}
            </p>
          ) : null}
          {gatewayCaptureId ? (
            <p style={{ margin: "0 0 4px", color: "#14532d", fontSize: 13 }}>
              Gateway Capture ID: {gatewayCaptureId}
            </p>
          ) : null}
          {gatewayPaymentId ? (
            <p style={{ margin: 0, color: "#14532d", fontSize: 13 }}>
              Gateway Payment ID: {gatewayPaymentId}
            </p>
          ) : null}
        </div>
        <p style={{ margin: "0 0 4px", color: "#14532d", fontSize: 12, lineHeight: 1.5 }}>
          Keep your Internal Reference ID and Gateway ID for support.
        </p>
        <p style={{ margin: "0 0 12px", color: "#14532d", fontSize: 12, lineHeight: 1.5 }}>
          Captured payments are traceable and can be resolved using these IDs.
        </p>
        {postPayTarget ? (
          <p style={{ margin: "0 0 12px", color: "#14532d", fontSize: 13 }}>
            Payment verified. Connecting you now...
          </p>
        ) : null}
        <a
          href={continueHref}
          target={continueHref.startsWith("https://") ? "_blank" : undefined}
          rel={continueHref.startsWith("https://") ? "noopener noreferrer" : undefined}
          style={{
            display: "inline-block",
            textDecoration: "none",
            background: "#15803d",
            color: "#ffffff",
            fontWeight: 700,
            borderRadius: 10,
            padding: "10px 14px",
          }}
        >
          {continueLabel}
        </a>

        <style>{`
          @keyframes successTrustTicker {
            0% { transform: translateX(6%); }
            100% { transform: translateX(-84%); }
          }

          @media (max-width: 760px) {
            @keyframes successTrustTicker {
              0% { transform: translateX(10%); }
              100% { transform: translateX(-118%); }
            }
          }
        `}</style>
      </section>
    </main>
  );
}
