"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FaPaypal, FaCreditCard } from "react-icons/fa";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";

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

const REGION_TO_CURRENCY = {
  US: "USD",
  IN: "INR",
  GB: "GBP",
  CA: "CAD",
  AU: "AUD",
  SG: "SGD",
  AE: "AED",
  DE: "EUR",
  FR: "EUR",
  IT: "EUR",
  ES: "EUR",
  NL: "EUR",
  IE: "EUR",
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

function detectCurrencyFromLocale() {
  if (typeof navigator === "undefined") return "USD";
  const locale = navigator.language || "";
  const region = locale.includes("-") ? locale.split("-")[1].toUpperCase() : "";
  return REGION_TO_CURRENCY[region] || "USD";
}

function isLikelyIndiaVisitor() {
  if (typeof navigator === "undefined") return false;
  try {
    const locale = String(navigator.language || "").toUpperCase();
    if (locale.endsWith("-IN")) return true;

    const timezone = String(Intl.DateTimeFormat().resolvedOptions().timeZone || "");
    if (timezone === "Asia/Kolkata") return true;

    const offsetMinutes = new Date().getTimezoneOffset();
    if (offsetMinutes === -330) return true;
  } catch {
    return false;
  }

  return false;
}

function inferCurrencyFromDisplay(displayText) {
  const text = String(displayText || "").toUpperCase();
  if (!text) return "";
  if (text.includes("INR") || text.includes("₹")) return "INR";
  if (text.includes("GBP") || text.includes("£")) return "GBP";
  if (text.includes("EUR") || text.includes("€")) return "EUR";
  if (text.includes("AED")) return "AED";
  if (text.includes("AUD")) return "AUD";
  if (text.includes("CAD")) return "CAD";
  if (text.includes("SGD")) return "SGD";
  if (text.includes("USD") || text.includes("$")) return "USD";
  return "";
}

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

export default function CheckoutPage() {
  const [amountUsd, setAmountUsd] = useState(21);
  const [orderRef, setOrderRef] = useState("AT-UNKNOWN");
  const [source, setSource] = useState("homepage_intake");
  const [serviceTitle, setServiceTitle] = useState("Astrology Consultation");
  const [displayPrice, setDisplayPrice] = useState("$21");
  const [currency, setCurrency] = useState("INR");
  const [usdToCurrency, setUsdToCurrency] = useState(USD_TO_CURRENCY_FALLBACK);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [isPayingByCard, setIsPayingByCard] = useState(false);
  const [cardError, setCardError] = useState("");
  const [paypalError, setPaypalError] = useState("");
  const [isIndiaVisitor, setIsIndiaVisitor] = useState(false);
  const [postPayTarget, setPostPayTarget] = useState("");
  const isFirstReadingFlow = String(serviceTitle || "").toLowerCase().includes("first");
  const shouldUseRazorpayOnly = isIndiaVisitor || currency === "INR";

  useEffect(() => {
    setIsIndiaVisitor(isLikelyIndiaVisitor());
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    const amount = parseAmount(params.get("amount"));
    const ref = params.get("ref") || "AT-UNKNOWN";
    const src = params.get("source") || "homepage_intake";
    const title = params.get("title") || "Astrology Consultation";
    const display = params.get("display") || `$${amount}`;
    const requestedCurrency = (params.get("currency") || "").toUpperCase();
    const inferredCurrency = inferCurrencyFromDisplay(display);
    const nextTarget = sanitizePostPayTarget(params.get("next"));

    setAmountUsd(amount);
    setOrderRef(ref);
    setSource(src);
    setServiceTitle(title);
    setDisplayPrice(display);
    setPostPayTarget(nextTarget);
    if (CURRENCY_OPTIONS.includes(requestedCurrency)) {
      setCurrency(requestedCurrency);
    } else if (CURRENCY_OPTIONS.includes(inferredCurrency)) {
      setCurrency(inferredCurrency);
    } else {
      setCurrency(detectCurrencyFromLocale());
    }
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
  const totalUsd = useMemo(() => amountUsd + amountUsd * 0.125, [amountUsd]);
  const dualAmountLabel = useMemo(() => {
    const usdLabel = formatMoney(totalUsd, "USD");
    const localLabel = formatMoney(total, currency);
    if (currency === "USD") {
      return usdLabel;
    }
    if (localLabel === usdLabel) {
      return usdLabel;
    }
    return `${usdLabel} (~${localLabel})`;
  }, [currency, total, totalUsd]);

  const paypalHref = useMemo(
    () => `/pay/paypal?amount=${amountUsd}&ref=${encodeURIComponent(orderRef)}&source=${encodeURIComponent(source)}${postPayTarget ? `&next=${encodeURIComponent(postPayTarget)}` : ""}`,
    [amountUsd, orderRef, source, postPayTarget]
  );

  const handlePay = () => {
    if (shouldUseRazorpayOnly) {
      setPaypalError("PayPal card flow is currently unreliable for India cards. Please use the Razorpay card button below.");
      return;
    }
    setPaypalError("");
    window.location.assign(paypalHref);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!RAZORPAY_KEY_ID) {
      setCardError("Card checkout is not configured yet.");
      return;
    }

    const scriptId = "razorpay-checkout-sdk";
    const existingScript = document.getElementById(scriptId);
    if (existingScript && window.Razorpay) {
      setRazorpayReady(true);
      return;
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => setRazorpayReady(true);
    script.onerror = () => setCardError("Failed to load secure card checkout. Please refresh and try again.");
    document.body.appendChild(script);

    return () => {
      script.onload = null;
      script.onerror = null;
    };
  }, []);

  const handleCardPay = useCallback(async () => {
    setCardError("");
    if (!window.Razorpay || !razorpayReady) {
      setCardError("Card checkout is still loading. Please try again in a moment.");
      return;
    }

    setIsPayingByCard(true);
    try {
      const orderResponse = await fetch(`${API}/api/razorpay/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(totalUsd.toFixed(2)),
          currency: "USD",
          ref: orderRef,
          source,
          title: serviceTitle,
        }),
      });

      const orderPayload = await orderResponse.json().catch(() => ({}));
      if (!orderResponse.ok || !orderPayload?.id) {
        throw new Error(orderPayload?.error || "Unable to create card payment order.");
      }

      const razorpay = new window.Razorpay({
        key: orderPayload.keyId || RAZORPAY_KEY_ID,
        order_id: orderPayload.id,
        amount: orderPayload.amount,
        currency: orderPayload.currency || "USD",
        name: "AheadTerra",
        description: `${serviceTitle} | ${orderRef}`,
        notes: {
          ref: orderRef,
          source,
        },
        handler: async (response) => {
          try {
            const verifyResponse = await fetch(`${API}/api/razorpay/verify`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyPayload = await verifyResponse.json().catch(() => ({}));
            if (!verifyResponse.ok || !verifyPayload?.ok) {
              throw new Error(verifyPayload?.error || "Card payment verification failed.");
            }
            const serverRef = String(orderPayload?.referenceId || orderRef || "AT-UNKNOWN").trim();
            const params = new URLSearchParams({
              ref: serverRef,
              source,
              gateway: "razorpay",
            });
            if (response?.razorpay_order_id) params.set("gatewayOrderId", String(response.razorpay_order_id));
            if (response?.razorpay_payment_id) params.set("gatewayPaymentId", String(response.razorpay_payment_id));
            if (postPayTarget) params.set("next", postPayTarget);
            window.location.assign(`/pay/success?${params.toString()}`);
          } catch (error) {
            setCardError(error.message || "Card payment verification failed. Please contact support.");
          } finally {
            setIsPayingByCard(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsPayingByCard(false);
          },
        },
        method: {
          card: true,
          upi: false,
          wallet: false,
          netbanking: false,
          emi: false,
          paylater: false,
        },
        theme: {
          color: "#0f4aa2",
        },
      });

      razorpay.open();
    } catch (error) {
      setCardError(error.message || "Unable to start card payment right now.");
      setIsPayingByCard(false);
    }
  }, [orderRef, postPayTarget, razorpayReady, serviceTitle, source, totalUsd]);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "radial-gradient(circle at top right, #dbeafe 0%, #f8fafc 45%, #f1f5f9 100%)",
        padding: "24px 14px",
      }}
    >
      <section style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div
          style={{
            margin: "0 0 10px",
            border: "1px solid #bfdbfe",
            background: "#eff6ff",
            borderRadius: 999,
            padding: "8px 10px",
            overflow: "hidden",
            whiteSpace: "nowrap",
          }}
        >
          <div
            style={{
              display: "inline-block",
              color: "#1e3a8a",
              fontWeight: 800,
              fontSize: 12,
              animation: "checkoutTrustTicker 24s linear infinite",
            }}
          >
            Industry-standard trust: gateway IDs + unique reference ID + email receipts + clear policy links.
          </div>
        </div>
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
            <p style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 14 }}>
              {isFirstReadingFlow
                ? "Includes: First online chat/call | Immediate connection after payment | No delay"
                : "Includes: Secure consultation activation after payment"}
            </p>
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

            <div style={{ display: "grid", gap: 10, marginBottom: 14 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  border: "1px solid #dbeafe",
                  borderRadius: 10,
                  padding: 10,
                  background: "#eff6ff",
                }}
              >
                <span style={{ color: "#1e3a8a", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <FaPaypal size={17} /> PayPal Checkout
                </span>
              </div>

              <button
                type="button"
                onClick={handlePay}
                disabled={shouldUseRazorpayOnly}
                style={{
                  width: "100%",
                  border: "none",
                  background: shouldUseRazorpayOnly ? "#94a3b8" : "linear-gradient(90deg, #1d4ed8 0%, #2563eb 100%)",
                  color: "#ffffff",
                  fontWeight: 800,
                  padding: "12px 14px",
                  borderRadius: 10,
                  cursor: shouldUseRazorpayOnly ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <FaPaypal size={17} />
                {shouldUseRazorpayOnly ? "PayPal not recommended for India cards" : `Pay with PayPal ${dualAmountLabel}`}
              </button>

              {paypalError ? (
                <p style={{ margin: "8px 0 0", color: "#b91c1c", fontSize: 12 }}>{paypalError}</p>
              ) : null}

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  border: "1px solid #dbe4f0",
                  borderRadius: 10,
                  padding: 10,
                  background: "#f8fafc",
                }}
              >
                <span style={{ color: "#0f172a", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <FaCreditCard size={16} /> Credit/Debit Cards (USD)
                </span>
              </div>

              <button
                type="button"
                onClick={handleCardPay}
                disabled={!razorpayReady || isPayingByCard}
                style={{
                  width: "100%",
                  border: "none",
                  background: !razorpayReady || isPayingByCard ? "#94a3b8" : "linear-gradient(90deg, #0f4aa2 0%, #2563eb 100%)",
                  color: "#ffffff",
                  fontWeight: 800,
                  padding: "12px 14px",
                  borderRadius: 10,
                  cursor: !razorpayReady || isPayingByCard ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <FaCreditCard size={16} />
                {isPayingByCard ? "Opening secure card checkout..." : `Pay by Card ${dualAmountLabel}`}
              </button>
            </div>

            {cardError ? (
              <p style={{ margin: "8px 0 0", color: "#b91c1c", fontSize: 12 }}>{cardError}</p>
            ) : null}

            <p style={{ margin: "8px 0 0", color: "#0f172a", fontSize: 13, fontWeight: 700, lineHeight: 1.5 }}>
              PayPal and Razorpay gateway IDs are recorded along with your internal reference ID.
            </p>
            <p style={{ margin: "4px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.5 }}>
              Use the same email and keep both IDs for Our Support, International Support, or India Support for faster traceability.
            </p>

            <p style={{ margin: "10px 0 0", color: "#64748b", fontSize: 12 }}>
              By clicking Pay, you agree to
              {" "}
              <a href="/terms" style={{ color: "#0f4aa2", fontWeight: 700 }}>
                Terms
              </a>
              ,
              {" "}
              <a href="/refund-policy" style={{ color: "#0f4aa2", fontWeight: 700 }}>
                Refund Policy
              </a>
              {" "}
              and
              {" "}
              <a href="/cancellation-policy" style={{ color: "#0f4aa2", fontWeight: 700 }}>
                Cancellation Policy
              </a>
              ,
              {" "}
              <a href="/business-compliance" style={{ color: "#0f4aa2", fontWeight: 700 }}>
                Business & GST
              </a>
              {" "}
              and
              {" "}
              <a href="/service-disclaimer" style={{ color: "#0f4aa2", fontWeight: 700 }}>
                Service Disclaimer
              </a>
              . Source: {source}
            </p>
            <p style={{ margin: "6px 0 0", color: "#0f172a", fontSize: 12, fontWeight: 700 }}>
              Safe and secure payment
            </p>
            <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12 }}>
              Method: PayPal (non-India) | Razorpay Cards (India) | Card charge currency: USD
            </p>
            <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12 }}>
              This card flow uses Razorpay secure checkout with card-only method selection.
            </p>
          </article>
        </div>
      </section>

      <style>{`
        @keyframes checkoutTrustTicker {
          0% { transform: translateX(6%); }
          100% { transform: translateX(-84%); }
        }

        @media (max-width: 760px) {
          @keyframes checkoutTrustTicker {
            0% { transform: translateX(10%); }
            100% { transform: translateX(-118%); }
          }
        }
      `}</style>
    </main>
  );
}
