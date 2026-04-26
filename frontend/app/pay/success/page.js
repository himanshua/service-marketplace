"use client";

import { useEffect, useState } from "react";

export default function PaymentSuccessPage() {
  const [ref, setRef] = useState("AT-UNKNOWN");
  const [source, setSource] = useState("homepage_intake");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    setRef(params.get("ref") || "AT-UNKNOWN");
    setSource(params.get("source") || "homepage_intake");
  }, []);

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
        <h1 style={{ margin: "0 0 8px", color: "#166534" }}>Payment Received</h1>
        <p style={{ margin: "0 0 10px", color: "#14532d" }}>
          Thank you. Your payment was completed successfully.
        </p>
        <p style={{ margin: "0 0 12px", color: "#166534", fontSize: 14 }}>
          Ref: {ref} | Source: {source}
        </p>
        <a
          href={`https://wa.me/919336254564?text=${encodeURIComponent(`Hi, payment done. Ref: ${ref}. Please continue my consultation.`)}`}
          target="_blank"
          rel="noopener noreferrer"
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
          Send Ref on WhatsApp
        </a>
      </section>
    </main>
  );
}
