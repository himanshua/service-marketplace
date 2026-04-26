"use client";

import { useEffect, useMemo, useState } from "react";

const PAYPAL_ME_BASE = process.env.NEXT_PUBLIC_PAYPAL_ME_URL || "https://www.paypal.com/paypalme/aheadterra";

function parseAmount(rawAmount) {
  const parsed = Number(rawAmount);
  if (!Number.isFinite(parsed) || parsed <= 0) return 21;
  return Math.round(parsed);
}

export default function PaypalPaymentRedirectPage() {
  const [amount, setAmount] = useState(21);
  const [ref, setRef] = useState("AT-UNKNOWN");
  const [source, setSource] = useState("homepage_intake");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    setAmount(parseAmount(params.get("amount")));
    setRef(params.get("ref") || "AT-UNKNOWN");
    setSource(params.get("source") || "homepage_intake");
  }, []);

  const paypalUrl = useMemo(() => {
    const base = `${PAYPAL_ME_BASE}/${amount}`;
    return `${base}?locale.x=en_US`;
  }, [amount]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.location.href = paypalUrl;
    }, 120);
    return () => window.clearTimeout(timer);
  }, [paypalUrl]);

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0f172a",
        color: "#e2e8f0",
        padding: 20,
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 560,
          background: "#111827",
          border: "1px solid #334155",
          borderRadius: 14,
          padding: 20,
          textAlign: "center",
        }}
      >
        <h1 style={{ margin: "0 0 8px", fontSize: 24 }}>Redirecting to PayPal</h1>
        <p style={{ margin: "0 0 12px", color: "#cbd5e1" }}>
          Amount: ${amount} USD
        </p>
        <p style={{ margin: "0 0 12px", color: "#94a3b8", fontSize: 13 }}>
          Payment Ref: {ref} | Source: {source}
        </p>
        <a
          href={paypalUrl}
          style={{
            display: "inline-block",
            background: "#2563eb",
            color: "#ffffff",
            textDecoration: "none",
            fontWeight: 800,
            borderRadius: 999,
            padding: "12px 20px",
          }}
        >
          Open PayPal Now
        </a>
      </section>
    </main>
  );
}
