"use client";

import { useEffect, useMemo, useState } from "react";

const USD_TO_CURRENCY = {
  USD: 1,
  INR: 83,
};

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
  const [billingName, setBillingName] = useState("");
  const [country, setCountry] = useState("India");
  const [taxId, setTaxId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [currency, setCurrency] = useState("INR");
  const [cardholderName, setCardholderName] = useState("");
  const [cardDisplayName, setCardDisplayName] = useState("");
  const [saveCard, setSaveCard] = useState(true);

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
    setBillingName(name);
    setCardholderName(name);
  }, []);

  const rate = USD_TO_CURRENCY[currency] || 1;
  const packageAmount = useMemo(() => amountUsd * rate, [amountUsd, rate]);
  const serviceFee = useMemo(() => amountUsd * 0.125 * rate, [amountUsd, rate]);
  const total = useMemo(() => packageAmount + serviceFee, [packageAmount, serviceFee]);

  const paypalHref = useMemo(
    () => `/pay/paypal?amount=${amountUsd}&ref=${encodeURIComponent(orderRef)}&source=${encodeURIComponent(source)}`,
    [amountUsd, orderRef, source]
  );

  const upiHref = useMemo(() => {
    const inrAmount = Math.round(amountUsd * USD_TO_CURRENCY.INR);
    return `/pay/upi?amount=${inrAmount}&note=${encodeURIComponent(`${serviceTitle} | ${orderRef}`)}&ref=${encodeURIComponent(orderRef)}`;
  }, [amountUsd, serviceTitle, orderRef]);

  const handlePay = () => {
    if (paymentMethod === "upi") {
      window.location.assign(upiHref);
      return;
    }
    window.location.assign(paypalHref);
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
                {Object.keys(USD_TO_CURRENCY).map((item) => (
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
              <label style={{ display: "flex", gap: 8, alignItems: "center", border: "1px solid #dbe4f0", borderRadius: 10, padding: 10 }}>
                <input
                  type="radio"
                  name="payment-method"
                  value="card"
                  checked={paymentMethod === "card"}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                />
                <span style={{ color: "#0f172a", fontWeight: 700 }}>Credit & Debit Cards</span>
              </label>
              <label style={{ display: "flex", gap: 8, alignItems: "center", border: "1px solid #dbe4f0", borderRadius: 10, padding: 10 }}>
                <input
                  type="radio"
                  name="payment-method"
                  value="paypal"
                  checked={paymentMethod === "paypal"}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                />
                <span style={{ color: "#0f172a", fontWeight: 700 }}>PayPal</span>
              </label>
              <label style={{ display: "flex", gap: 8, alignItems: "center", border: "1px solid #dbe4f0", borderRadius: 10, padding: 10 }}>
                <input
                  type="radio"
                  name="payment-method"
                  value="upi"
                  checked={paymentMethod === "upi"}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                />
                <span style={{ color: "#0f172a", fontWeight: 700 }}>UPI (India)</span>
              </label>
            </div>

            {(paymentMethod === "card" || paymentMethod === "paypal") && (
              <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ color: "#334155", fontSize: 13 }}>Cardholder's name</span>
                  <input
                    value={cardholderName}
                    onChange={(event) => setCardholderName(event.target.value)}
                    placeholder="As written on card"
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </label>
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ color: "#334155", fontSize: 13 }}>Card display name (optional)</span>
                  <input
                    value={cardDisplayName}
                    maxLength={30}
                    onChange={(event) => setCardDisplayName(event.target.value)}
                    placeholder="e.g. Personal card"
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </label>
                <label style={{ display: "flex", gap: 8, alignItems: "center", color: "#334155", fontSize: 13 }}>
                  <input type="checkbox" checked={saveCard} onChange={(event) => setSaveCard(event.target.checked)} />
                  Save this card for future payments
                </label>
              </div>
            )}

            <h3 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 16 }}>Billing information</h3>
            <div style={{ display: "grid", gap: 10 }}>
              <label style={{ display: "grid", gap: 4 }}>
                <span style={{ color: "#334155", fontSize: 13 }}>Billing name</span>
                <input
                  value={billingName}
                  onChange={(event) => setBillingName(event.target.value)}
                  placeholder="Your billing name"
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </label>
              <label style={{ display: "grid", gap: 4 }}>
                <span style={{ color: "#334155", fontSize: 13 }}>Country</span>
                <input
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  placeholder="Country"
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </label>
              <label style={{ display: "grid", gap: 4 }}>
                <span style={{ color: "#334155", fontSize: 13 }}>Tax ID (optional)</span>
                <input
                  value={taxId}
                  onChange={(event) => setTaxId(event.target.value)}
                  placeholder="Tax/GST number"
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </label>
            </div>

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
              Pay {formatMoney(total, currency)}
            </button>

            <p style={{ margin: "10px 0 0", color: "#64748b", fontSize: 12 }}>
              By clicking Pay, you agree to terms and payment policy. Source: {source}
            </p>
            <p style={{ margin: "6px 0 0", color: "#0f172a", fontSize: 12, fontWeight: 700 }}>
              Safe and secure payment
            </p>
            <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12 }}>
              Method: {paymentMethod === "upi" ? "UPI" : "Card / PayPal gateway"} | Currency: {CURRENCY_SYMBOL[currency] ? currency : "USD"}
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
