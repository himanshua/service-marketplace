"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const PAYPAL_MODE = (process.env.NEXT_PUBLIC_PAYPAL_MODE || "live").toLowerCase();
const PAYPAL_CLIENT_ID =
  PAYPAL_MODE === "live"
    ? process.env.NEXT_PUBLIC_PAYPAL_LIVE_CLIENT_ID
    : process.env.NEXT_PUBLIC_PAYPAL_SANDBOX_CLIENT_ID;
const PAYPAL_CURRENCY = process.env.NEXT_PUBLIC_PAYPAL_CURRENCY || "USD";
const PAYPAL_ME_BASE = process.env.NEXT_PUBLIC_PAYPAL_ME_URL || "https://www.paypal.com/paypalme/aheadterra";
const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";

const PAYPAL_SDK_URL = PAYPAL_CLIENT_ID
  ? `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&currency=${PAYPAL_CURRENCY}`
  : null;

function getPaypalErrorMessage(error, fallbackMessage) {
  if (!error) return fallbackMessage;

  const directMessage = String(error?.message || error?.error || "").trim();
  if (directMessage) return directMessage;

  const detailMessage = String(error?.details?.[0]?.description || error?.details?.[0]?.issue || "").trim();
  if (detailMessage) return detailMessage;

  const nameMessage = String(error?.name || "").trim();
  const debugId = String(error?.debug_id || error?.debugId || "").trim();
  if (nameMessage && debugId) {
    return `${nameMessage}. Debug ID: ${debugId}`;
  }
  if (nameMessage) return nameMessage;

  try {
    const serialized = JSON.stringify(error);
    if (serialized && serialized !== "{}") return serialized;
  } catch {
    // Ignore JSON serialization failures.
  }

  return fallbackMessage;
}

function parseAmount(rawAmount) {
  const parsed = Number(rawAmount);
  if (!Number.isFinite(parsed) || parsed <= 0) return 21;
  return Math.round(parsed);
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

export default function PaypalPaymentRedirectPage() {
  const [amount, setAmount] = useState(21);
  const [ref, setRef] = useState("AT-UNKNOWN");
  const [source, setSource] = useState("homepage_intake");
  const [returnToken, setReturnToken] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState("");
  const [paypalReady, setPaypalReady] = useState(false);
  const [paypalError, setPaypalError] = useState("");
  const [isLoadingPaypal, setIsLoadingPaypal] = useState(false);
  const [isCapturingPayment, setIsCapturingPayment] = useState(false);
  const [isCheckingDiagnostics, setIsCheckingDiagnostics] = useState(false);
  const [diagnosticsMessage, setDiagnosticsMessage] = useState("");
  const [postPayTarget, setPostPayTarget] = useState("");
  const paypalContainerRef = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    setAmount(parseAmount(params.get("amount")));
    setRef(params.get("ref") || "AT-UNKNOWN");
    setSource(params.get("source") || "homepage_intake");
    setPostPayTarget(sanitizePostPayTarget(params.get("next")));
    const token = String(params.get("token") || "").trim();
    setReturnToken(token);
    if (token) {
      setPaypalError(
        "PayPal returned without approval. This usually means card/currency routing was not accepted for this checkout."
      );
    }
  }, []);

  const paypalUrl = useMemo(() => `${PAYPAL_ME_BASE}/${amount}?locale.x=en_US`, [amount]);
  const razorpayFallbackUrl = useMemo(() => {
    const params = new URLSearchParams({
      amount: String(amount),
      ref,
      source,
      currency: "USD",
    });
    if (postPayTarget) params.set("next", postPayTarget);
    return `/pay/checkout?${params.toString()}`;
  }, [amount, ref, source, postPayTarget]);

  const createOrder = useCallback(async () => {
    const payload = {
      amount: amount.toFixed(2),
      currency: PAYPAL_CURRENCY,
      intent: "CAPTURE",
      description: `AheadTerra Consultation | ${ref}`,
      metadata: {
        product: "consultation",
        source,
        ref,
      },
    };

    if (typeof window !== "undefined") {
      payload.returnUrl = window.location.href;
      payload.cancelUrl = window.location.href;
    }

    const response = await fetch(`${API}/api/paypal/order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const raw = await response.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }

    if (!response.ok || !data?.id) {
      throw new Error(
        data?.error ||
          data?.message ||
          raw ||
          `Unable to create PayPal order (HTTP ${response.status}).`
      );
    }

    setCreatedOrderId(String(data.id || "").trim());

    return data.id;
  }, [amount, ref, source]);

  const captureOrder = useCallback(async (orderId) => {
    const response = await fetch(`${API}/api/paypal/order/${orderId}/capture`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        metadata: {
          product: "consultation",
          source,
          ref,
        },
      }),
    });

    const raw = await response.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }

    if (!response.ok || !data) {
      throw new Error(
        data?.error ||
          data?.message ||
          raw ||
          `Unable to capture PayPal order (HTTP ${response.status}).`
      );
    }

    return data;
  }, [ref, source]);

  const fetchOrderDiagnostics = useCallback(async () => {
    const orderId = String(createdOrderId || "").trim();
    if (!orderId) {
      setDiagnosticsMessage("No PayPal order ID yet. Click PayPal first, then retry diagnostics.");
      return;
    }

    setIsCheckingDiagnostics(true);
    setDiagnosticsMessage("");

    try {
      const response = await fetch(`${API}/api/paypal/order/${orderId}`);
      const raw = await response.text();
      let data = null;
      try {
        data = JSON.parse(raw);
      } catch {
        data = null;
      }

      if (!response.ok || !data) {
        const errorMessage = data?.error || raw || `Diagnostics request failed (HTTP ${response.status}).`;
        const debugId = data?.debugId ? ` Debug ID: ${data.debugId}` : "";
        setDiagnosticsMessage(`${errorMessage}${debugId}`);
        return;
      }

      const status = String(data?.status || "UNKNOWN");
      const debugId = data?.debugId ? ` | Debug ID: ${data.debugId}` : "";
      setDiagnosticsMessage(`Order ${orderId} status: ${status}${debugId}`);
    } catch (error) {
      setDiagnosticsMessage(error?.message || "Unable to fetch PayPal diagnostics right now.");
    } finally {
      setIsCheckingDiagnostics(false);
    }
  }, [createdOrderId]);

  useEffect(() => {
    if (!PAYPAL_SDK_URL) {
      setPaypalError("PayPal is not configured yet. Missing client ID.");
      return;
    }

    const scriptId = "paypal-checkout-sdk-script";
    const existingScript = document.getElementById(scriptId);
    if (existingScript) {
      if (window.paypal?.Buttons) {
        setPaypalReady(true);
      }
      return;
    }

    setIsLoadingPaypal(true);
    const script = document.createElement("script");
    script.id = scriptId;
    script.src = PAYPAL_SDK_URL + (PAYPAL_MODE === "sandbox" ? "&debug=true" : "");
    script.async = true;
    script.onload = () => {
      setPaypalReady(true);
      setIsLoadingPaypal(false);
    };
    script.onerror = () => {
      setPaypalError("Failed to load PayPal checkout. Please refresh and try again.");
      setIsLoadingPaypal(false);
    };
    document.body.appendChild(script);

    return () => {
      script.onload = null;
      script.onerror = null;
    };
  }, []);

  useEffect(() => {
    if (!paypalReady || !paypalContainerRef.current) return;
    const paypal = window.paypal;
    if (!paypal?.Buttons) {
      setPaypalError("PayPal checkout did not initialize correctly.");
      return;
    }

    setPaypalError("");
    paypalContainerRef.current.innerHTML = "";

    const buttons = paypal
      .Buttons({
        style: {
          layout: "vertical",
          color: "gold",
          shape: "rect",
          label: "paypal",
        },
        createOrder: () =>
          createOrder().catch((error) => {
            setPaypalError(getPaypalErrorMessage(error, "Unable to create PayPal order."));
            throw error;
          }),
        onApprove: async (data) => {
          setPaypalError("");
          setIsCapturingPayment(true);
          try {
            const captureData = await captureOrder(data.orderID);
            const serverRef = String(captureData?.referenceId || ref || "AT-UNKNOWN").trim();
            const gatewayOrderId = String(data?.orderID || "").trim();
            const gatewayCaptureId =
              String(captureData?.purchase_units?.[0]?.payments?.captures?.[0]?.id || "").trim();
            const params = new URLSearchParams({
              ref: serverRef,
              source,
              gateway: "paypal",
            });
            if (gatewayOrderId) params.set("gatewayOrderId", gatewayOrderId);
            if (gatewayCaptureId) params.set("gatewayCaptureId", gatewayCaptureId);
            if (postPayTarget) params.set("next", postPayTarget);
            window.location.assign(`/pay/success?${params.toString()}`);
          } catch (error) {
            setPaypalError(getPaypalErrorMessage(error, "Payment approval failed. Please try again."));
          } finally {
            setIsCapturingPayment(false);
          }
        },
        onCancel: () => {
          setPaypalError("PayPal checkout was cancelled. You can retry anytime.");
        },
        onError: (error) => {
          setPaypalError(getPaypalErrorMessage(error, "PayPal encountered an issue. Please refresh and retry."));
        },
      })
      .render(paypalContainerRef.current);

    return () => {
      if (typeof buttons?.close === "function") {
        buttons.close();
      }
    };
  }, [paypalReady, createOrder, captureOrder, postPayTarget, ref, source]);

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
        <div
          style={{
            margin: "0 0 10px",
            border: "1px solid #334155",
            background: "#0f172a",
            borderRadius: 999,
            padding: "8px 10px",
            overflow: "hidden",
            whiteSpace: "nowrap",
          }}
        >
          <div
            style={{
              display: "inline-block",
              color: "#93c5fd",
              fontWeight: 800,
              fontSize: 12,
              animation: "paypalTrustTicker 24s linear infinite",
            }}
          >
            Industry-standard trust: gateway IDs + unique reference ID + email receipts + clear policy links.
          </div>
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 24 }}>Redirecting to PayPal</h1>
        <p style={{ margin: "0 0 12px", color: "#cbd5e1" }}>
          Amount: ${amount} USD
        </p>
        <p style={{ margin: "0 0 12px", color: "#94a3b8", fontSize: 13 }}>
          Payment Ref: {ref} | Source: {source}
        </p>
        <p style={{ margin: "0 0 4px", color: "#cbd5e1", fontSize: 12, lineHeight: 1.5 }}>
          Gateway IDs and your internal reference are recorded for traceability.
        </p>
        <p style={{ margin: "0 0 12px", color: "#94a3b8", fontSize: 12, lineHeight: 1.5 }}>
          Keep both IDs so Our Support, International Support, or India Support can verify payment quickly.
        </p>
        <h1 style={{ margin: "0 0 8px", fontSize: 24 }}>Pay with PayPal Checkout</h1>
        {isLoadingPaypal ? (
          <p style={{ margin: "0 0 12px", color: "#cbd5e1" }}>Loading secure PayPal checkout...</p>
        ) : null}
        {isCapturingPayment ? (
          <p style={{ margin: "0 0 12px", color: "#cbd5e1" }}>Confirming your payment...</p>
        ) : null}
        {paypalError ? (
          <p style={{ margin: "0 0 12px", color: "#fca5a5", fontSize: 13 }}>{paypalError}</p>
        ) : null}
        {diagnosticsMessage ? (
          <p style={{ margin: "0 0 12px", color: "#fca5a5", fontSize: 13 }}>{diagnosticsMessage}</p>
        ) : null}
        {returnToken ? (
          <p style={{ margin: "0 0 12px", color: "#fde68a", fontSize: 13 }}>
            Return token: {returnToken}
          </p>
        ) : null}
        <div ref={paypalContainerRef} style={{ minHeight: 44 }} />
        <p style={{ margin: "10px 0 8px", color: "#cbd5e1", fontSize: 13 }}>
          If Pay Now does nothing after entering card details, check the live order status here:
        </p>
        <button
          type="button"
          onClick={fetchOrderDiagnostics}
          disabled={isCheckingDiagnostics}
          style={{
            border: "none",
            background: isCheckingDiagnostics ? "#64748b" : "#0f4aa2",
            color: "#ffffff",
            fontWeight: 700,
            borderRadius: 999,
            padding: "10px 16px",
            cursor: isCheckingDiagnostics ? "not-allowed" : "pointer",
          }}
        >
          {isCheckingDiagnostics ? "Checking PayPal status..." : "Check PayPal order status"}
        </button>
        {createdOrderId ? (
          <p style={{ margin: "8px 0 0", color: "#94a3b8", fontSize: 12 }}>
            Latest PayPal order ID: {createdOrderId}
          </p>
        ) : null}
        <p style={{ margin: "12px 0 8px", color: "#cbd5e1", fontSize: 13 }}>
          If PayPal says seller does not accept your currency, continue instantly with card fallback:
        </p>
        <a
          href={razorpayFallbackUrl}
          style={{
            display: "inline-block",
            background: "#0f4aa2",
            color: "#ffffff",
            textDecoration: "none",
            fontWeight: 700,
            borderRadius: 999,
            padding: "10px 16px",
          }}
        >
          Pay with Razorpay Card (Recommended)
        </a>
        <p style={{ margin: "12px 0 8px", color: "#94a3b8", fontSize: 13 }}>
          Backup option if checkout does not load:
        </p>
        <a
          href={paypalUrl}
          style={{
            display: "inline-block",
            background: "#2563eb",
            color: "#ffffff",
            textDecoration: "none",
            fontWeight: 700,
            borderRadius: 999,
            padding: "10px 16px",
          }}
        >
          Open PayPal.Me backup
        </a>

        <style>{`
          @keyframes paypalTrustTicker {
            0% { transform: translateX(6%); }
            100% { transform: translateX(-84%); }
          }

          @media (max-width: 760px) {
            @keyframes paypalTrustTicker {
              0% { transform: translateX(10%); }
              100% { transform: translateX(-118%); }
            }
          }
        `}</style>
      </section>
    </main>
  );
}
