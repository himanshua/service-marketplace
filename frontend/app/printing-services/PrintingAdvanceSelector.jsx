"use client";

import { useEffect, useMemo, useState } from "react";

const USD_TO_CURRENCY_FALLBACK = {
  USD: 1,
  INR: 95,
  AUD: 1.53,
  EUR: 0.92,
  GBP: 0.78,
  CAD: 1.37,
  SGD: 1.35,
  AED: 3.67,
};

const CURRENCY_OPTIONS = ["USD", "INR", "AUD", "EUR", "GBP", "CAD", "SGD", "AED"];

const REGION_TO_CURRENCY = {
  US: "USD",
  IN: "INR",
  AU: "AUD",
  GB: "GBP",
  CA: "CAD",
  SG: "SGD",
  AE: "AED",
  DE: "EUR",
  FR: "EUR",
};

function detectCurrencyFromLocale() {
  if (typeof navigator === "undefined") return "INR";
  const locale = navigator.language || "";
  const region = locale.includes("-") ? locale.split("-")[1].toUpperCase() : "";
  return REGION_TO_CURRENCY[region] || "INR";
}

function formatMoney(amount, currency) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount);
}

export default function PrintingAdvanceSelector() {
  const [amountUsd, setAmountUsd] = useState(11);
  const [currency, setCurrency] = useState("INR");
  const [rates, setRates] = useState(USD_TO_CURRENCY_FALLBACK);

  useEffect(() => {
    setCurrency(detectCurrencyFromLocale());
  }, []);

  useEffect(() => {
    let ignore = false;

    async function fetchRates() {
      try {
        const response = await fetch("https://api.frankfurter.app/latest?from=USD");
        if (!response.ok) return;
        const data = await response.json();
        const liveRates = data?.rates && typeof data.rates === "object" ? data.rates : {};
        if (ignore) return;
        setRates({
          ...USD_TO_CURRENCY_FALLBACK,
          ...liveRates,
          USD: 1,
        });
      } catch {
        // keep fallback rates
      }
    }

    fetchRates();
    return () => {
      ignore = true;
    };
  }, []);

  const safeAmountUsd = useMemo(() => {
    const parsed = Number(amountUsd);
    if (!Number.isFinite(parsed) || parsed <= 0) return 11;
    return parsed;
  }, [amountUsd]);

  const rate = rates[currency] || 1;
  const localAmount = safeAmountUsd * rate;

  const checkoutHref = useMemo(() => {
    const roundedAmount = Math.max(1, Math.round(safeAmountUsd));
    const display =
      currency === "USD"
        ? `$${roundedAmount} advance`
        : `$${roundedAmount} advance (~${formatMoney(localAmount, currency)})`;

    const params = new URLSearchParams({
      amount: String(roundedAmount),
      ref: "AT-PRINT-ADVANCE-CUSTOM",
      source: "printing_services_card",
      title: "Printing and Plotting Advance",
      currency,
      display,
    });

    return `/pay/checkout?${params.toString()}`;
  }, [currency, localAmount, safeAmountUsd]);

  return (
    <div
      style={{
        border: "1px solid #d9e2ec",
        borderRadius: 10,
        background: "#ffffff",
        padding: 10,
        display: "grid",
        gap: 8,
      }}
    >
      <p data-cms-detail-id="payment-amount-heading" style={{ margin: 0, fontWeight: 700, color: "#0f172a", fontSize: 13 }}>Choose advance amount</p>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 8 }}>
        <input
          type="number"
          min={1}
          step={1}
          value={amountUsd}
          onChange={(event) => setAmountUsd(event.target.value)}
          aria-label="Advance amount in USD"
          placeholder="Amount in USD"
          style={{
            border: "1px solid #cbd5e1",
            borderRadius: 8,
            padding: "9px 10px",
            fontSize: 14,
            color: "#0f172a",
          }}
        />
        <select
          value={currency}
          onChange={(event) => setCurrency(event.target.value)}
          aria-label="Local currency"
          style={{
            border: "1px solid #cbd5e1",
            borderRadius: 8,
            padding: "9px 10px",
            fontSize: 14,
            color: "#0f172a",
            background: "#fff",
          }}
        >
          {CURRENCY_OPTIONS.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </div>

      <p data-cms-text-source="dynamic" style={{ margin: 0, color: "#1f2a44", fontSize: 13 }}>
        Equivalent: <strong data-cms-text-source="dynamic">{formatMoney(localAmount, currency)}</strong>
      </p>

      <a data-cms-point-id="payment-button-label" data-cms-text-source="legacy" data-cms-href-source="dynamic" href={checkoutHref} className="at-cta-btn at-cta-secondary" style={{ justifySelf: "start" }}>
        Pay Advance by Card
      </a>
    </div>
  );
}
