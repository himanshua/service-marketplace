"use client";

import { useEffect, useMemo, useState } from "react";

const UPI_ID = "9336254564.1@hdfc";
const PAYEE_NAME = "Himanshu Tiwari";

export default function UpiPaymentPage() {
  const [amount, setAmount] = useState("1001");
  const [note, setNote] = useState("AheadTerra Reading/Chat");
  const [ref, setRef] = useState("AT-UNKNOWN");

  const upiIntentUrl = useMemo(
    () =>
      `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${encodeURIComponent(
        amount
      )}&cu=INR&tn=${encodeURIComponent(note)}`,
    [amount, note]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    const amountParam = params.get("amount");
    const noteParam = params.get("note");
    const refParam = params.get("ref");
    if (amountParam && /^\d+(\.\d{1,2})?$/.test(amountParam)) setAmount(amountParam);
    if (noteParam) setNote(noteParam);
    if (refParam) setRef(refParam);
  }, []);

  useEffect(() => {
    // Try to open UPI apps automatically when this page loads on mobile.
    const timer = window.setTimeout(() => {
      window.location.href = upiIntentUrl;
    }, 150);
    return () => window.clearTimeout(timer);
  }, [upiIntentUrl]);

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
          maxWidth: 520,
          background: "#111827",
          border: "1px solid #334155",
          borderRadius: 14,
          padding: 20,
          textAlign: "center",
        }}
      >
        <h1 style={{ margin: "0 0 8px", fontSize: 24 }}>Pay Now via UPI</h1>
        <p style={{ margin: "0 0 16px", color: "#cbd5e1" }}>
          UPI ID: {UPI_ID} | Amount: INR {amount}
        </p>
        <p style={{ margin: "0 0 10px", color: "#94a3b8", fontSize: 13 }}>Payment Ref: {ref}</p>
        <a
          href={upiIntentUrl}
          style={{
            display: "inline-block",
            background: "#2563eb",
            color: "#ffffff",
            textDecoration: "none",
            fontWeight: 800,
            borderRadius: 999,
            padding: "12px 20px",
            marginBottom: 16,
          }}
        >
          Pay Now (Open UPI App)
        </a>
        <p style={{ margin: "0 0 14px", color: "#94a3b8", fontSize: 14 }}>
          If the app does not open, scan this QR code in any UPI app.
        </p>
        <img
          src="/images/UPI.jpg"
          alt="UPI QR code"
          style={{ width: "100%", maxWidth: 360, borderRadius: 10, border: "1px solid #334155" }}
        />
      </section>
    </main>
  );
}
