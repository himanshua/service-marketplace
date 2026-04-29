"use client";

import { useEffect, useMemo, useState } from "react";

const USD_TO_CURRENCY_FALLBACK = {
  USD: 1,
  INR: 95,
  EUR: 0.92,
  GBP: 0.78,
  CAD: 1.37,
  AUD: 1.53,
  SGD: 1.35,
  AED: 3.67,
};

const CURRENCY_OPTIONS = ["USD", "INR", "EUR", "GBP", "CAD", "AUD", "SGD", "AED"];

const CURRENCY_SYMBOL = {
  USD: "$",
  INR: "INR ",
};

function parseAmount(rawAmount) {
  const parsed = Number(rawAmount);
  if (!Number.isFinite(parsed) || parsed <= 0) return 21;
  return Math.round(parsed);
}

function formatMoney(amount, currency) {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "INR" ? 2 : 2,
    minimumFractionDigits: 2,
  }).format(safeAmount);
}

export default function CheckoutPage() {
  const [amountUsd, setAmountUsd] = useState(21);
  const [orderRef, setOrderRef] = useState("AT-UNKNOWN");
  const [source, setSource] = useState("homepage_intake");
  const [serviceTitle, setServiceTitle] = useState("Astrology Consultation");
  const [displayPrice, setDisplayPrice] = useState("$21");
  const [currency, setCurrency] = useState("INR");
  const [usdToCurrency, setUsdToCurrency] = useState(USD_TO_CURRENCY_FALLBACK);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    const amount = parseAmount(params.get("amount"));
    const ref = params.get("ref") || "AT-UNKNOWN";
    const src = params.get("source") || "homepage_intake";
    const title = params.get("title") || "Astrology Consultation";
    const display = params.get("display") || `$${amount}`;
    const name = params.get("name") || "";

    setAmountUsd(amount);
    setOrderRef(ref);
    setSource(src);
    setServiceTitle(title);
    setDisplayPrice(display);
  }, []);

  useEffect(() => {
    let ignore = false;
    async function fetchLiveRates() {
      try {
        const response = await fetch("https://api.frankfurter.app/latest?from=USD");
        if (!response.ok) return;
        const data = await response.json();
        const liveRates = data?.rates && typeof data.rates === "object" ? data.rates : {};
        if (ignore) return;
        setUsdToCurrency({
          ...USD_TO_CURRENCY_FALLBACK,
          ...liveRates,
          USD: 1,
        });
      } catch {
        // Keep fallback rates when live fetch fails.
      }
    }

    fetchLiveRates();
    return () => {
      ignore = true;
    };
  }, []);

  const rate = usdToCurrency[currency] || 1;
  const packageAmount = useMemo(() => amountUsd * rate, [amountUsd, rate]);
  const serviceFee = useMemo(() => amountUsd * 0.125 * rate, [amountUsd, rate]);
  const total = useMemo(() => packageAmount + serviceFee, [packageAmount, serviceFee]);

  const paypalHref = useMemo(
    () => `/pay/paypal?amount=${amountUsd}&ref=${encodeURIComponent(orderRef)}&source=${encodeURIComponent(source)}`,
    [amountUsd, orderRef, source]
  );

  const upiHref = useMemo(() => {
    const inrAmount = total.toFixed(2);
    const note = `${serviceTitle} | ${orderRef}`;
    return `/pay/upi?amount=${encodeURIComponent(inrAmount)}&note=${encodeURIComponent(note)}&ref=${encodeURIComponent(orderRef)}`;
  }, [orderRef, serviceTitle, total]);

  const handlePay = () => {
    window.location.assign(paypalHref);
  };

  const handleUpiPay = () => {
    window.location.assign(upiHref);
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "radial-gradient(circle at top right, #dbeafe 0%, #f8fafc 45%, #f1f5f9 100%)",
        padding: "24px 14px",
      }}
    >
      <section style={{ maxWidth: 1100, margin: "0 auto" }}>
        <h1 style={{ margin: "0 0 6px", color: "#0f172a", fontSize: 30 }}>Secure Checkout</h1>
        <p style={{ margin: "0 0 16px", color: "#334155" }}>
          Complete your order in one step. Your payment details stay protected.
        </p>

        <div
          style={{
            display: "grid",
            gap: 16,
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            alignItems: "start",
          }}
        >
          <article
            style={{
              background: "#ffffff",
              border: "1px solid #dbe4f0",
              borderRadius: 14,
              padding: 16,
            }}
          >
            <h2 style={{ margin: "0 0 12px", color: "#0f172a", fontSize: 20 }}>Order details</h2>
            <p style={{ margin: "0 0 4px", color: "#0f172a", fontWeight: 700 }}>{serviceTitle}</p>
            <p style={{ margin: "0 0 10px", color: "#475569", fontSize: 14 }}>Includes: 100 credits | 2 days delivery</p>
            <p style={{ margin: "0 0 12px", color: "#1d4ed8", fontWeight: 700 }}>{displayPrice}</p>

            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 10, display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#334155" }}>
                <span>Selected package</span>
                <strong>{formatMoney(packageAmount, currency)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#334155" }}>
                <span>Service fee</span>
                <strong>{formatMoney(serviceFee, currency)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#0f172a", fontSize: 18 }}>
                <span>Total</span>
                <strong>{formatMoney(total, currency)}</strong>
              </div>
              <p style={{ margin: 0, color: "#64748b", fontSize: 12 }}>Order ref: {orderRef}</p>
            </div>

            <div
              style={{
                marginTop: 14,
                border: "1px solid #dbeafe",
                background: "#eff6ff",
                borderRadius: 10,
                padding: 10,
              }}
            >
              <p style={{ margin: "0 0 6px", color: "#1e3a8a", fontWeight: 700 }}>Payment currency options</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {CURRENCY_OPTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCurrency(item)}
                    style={{
                      border: currency === item ? "2px solid #1d4ed8" : "1px solid #93c5fd",
                      background: "#ffffff",
                      color: "#0f172a",
                      padding: "8px 10px",
                      borderRadius: 8,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <p style={{ margin: "8px 0 0", color: "#1e3a8a", fontSize: 12 }}>
                You pay in {currency}. Final settlement and conversion are handled by the payment gateway.
              </p>
            </div>

            <div
              style={{
                marginTop: 14,
                border: "1px solid #dcfce7",
                background: "#f0fdf4",
                borderRadius: 10,
                padding: 10,
              }}
            >
              <p style={{ margin: "0 0 4px", color: "#166534", fontWeight: 700 }}>We have your back</p>
              <p style={{ margin: "0 0 4px", color: "#166534", fontSize: 13 }}>100% secure payments. Financial details are encrypted.</p>
              <p style={{ margin: 0, color: "#166534", fontSize: 13 }}>Questions about payments? Contact support on WhatsApp after payment.</p>
            </div>
          </article>

          <article
            style={{
              background: "#ffffff",
              border: "1px solid #dbe4f0",
              borderRadius: 14,
              padding: 16,
            }}
          >
            <h2 style={{ margin: "0 0 12px", color: "#0f172a", fontSize: 20 }}>Choose payment method</h2>
            <p style={{ margin: "0 0 10px", color: "#475569", fontSize: 14 }}>Guaranteed secure payments</p>

            <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  border: "1px solid #dbe4f0",
                  borderRadius: 10,
                  padding: 10,
                  background: "#f8fafc",
                }}
              >
                <span style={{ color: "#0f172a", fontWeight: 700 }}>Credit & Debit Cards</span>
                <span style={{ color: "#b45309", fontSize: 12, fontWeight: 700 }}>Coming soon</span>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  border: "1px solid #dbeafe",
                  borderRadius: 10,
                  padding: 10,
                  background: "#eff6ff",
                }}
              >
                <span style={{ color: "#1e3a8a", fontWeight: 700 }}>PayPal</span>
                <span style={{ color: "#1d4ed8", fontSize: 12, fontWeight: 700 }}>Available now</span>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  border: "1px solid #dcfce7",
                  borderRadius: 10,
                  padding: 10,
                  background: "#f0fdf4",
                }}
              >
                <span style={{ color: "#166534", fontWeight: 700 }}>UPI (India)</span>
                <span style={{ color: "#166534", fontSize: 12, fontWeight: 700 }}>Available now</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleUpiPay}
              style={{
                width: "100%",
                border: "none",
                background: "linear-gradient(90deg, #15803d 0%, #16a34a 100%)",
                color: "#ffffff",
                fontWeight: 800,
                padding: "12px 14px",
                borderRadius: 10,
                cursor: "pointer",
              }}
            >
              Pay with UPI (India) {formatMoney(total, currency === "INR" ? "INR" : "INR")}
            </button>

            <p style={{ margin: "8px 0 0", color: "#166534", fontSize: 12 }}>
              For India domestic payments, use UPI. PayPal works best for international payments.
            </p>

            <button
              type="button"
              onClick={handlePay}
              style={{
                marginTop: 16,
                width: "100%",
                border: "none",
                background: "linear-gradient(90deg, #1d4ed8 0%, #2563eb 100%)",
                color: "#ffffff",
                fontWeight: 800,
                padding: "12px 14px",
                borderRadius: 10,
                cursor: "pointer",
              }}
            >
              Pay with PayPal {formatMoney(total, currency)}
            </button>

            <p style={{ margin: "10px 0 0", color: "#64748b", fontSize: 12 }}>
              By clicking Pay, you agree to terms and payment policy. Source: {source}
            </p>
            <p style={{ margin: "6px 0 0", color: "#0f172a", fontSize: 12, fontWeight: 700 }}>
              Safe and secure payment
            </p>
            <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12 }}>
              Method: UPI (India), PayPal (international), Card (coming soon) | Currency: {CURRENCY_SYMBOL[currency] ? currency : "USD"}
            </p>
            <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12 }}>
              Card payments will be enabled after Stripe activation.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
