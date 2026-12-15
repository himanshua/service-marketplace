"use client";

import { useEffect, useState } from "react";
import { RowShareMenu } from "../components/RowShareMenu";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";
const USD_TO_LOCAL_FALLBACK = { USD: 1, INR: 95, EUR: 0.92, GBP: 0.78, CAD: 1.37, AUD: 1.53, SGD: 1.35, AED: 3.67 };
const COUNTRY_CURRENCY = { IN: "INR", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", SG: "SGD", AE: "AED", DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR", NL: "EUR", IE: "EUR" };
const PRICE_USD = 30;

function money(value, currency) {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : undefined, { style: "currency", currency, maximumFractionDigits: currency === "INR" ? 0 : 2 }).format(value);
  } catch {
    return `${currency} ${Number(value).toFixed(2)}`;
  }
}

export default function CctvInstallationClient() {
  const [currency, setCurrency] = useState("INR");
  const [rates, setRates] = useState(USD_TO_LOCAL_FALLBACK);
  const [form, setForm] = useState({ name: "", phone: "", email: "", country: "", city: "", postalCode: "", address: "", cameraCount: "1", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("https://ipapi.co/json/")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        const detectedCurrency = COUNTRY_CURRENCY[String(data?.country_code || "").toUpperCase()];
        if (active && detectedCurrency) setCurrency(detectedCurrency);
      })
      .catch(() => {});

    fetch("https://api.frankfurter.app/latest?from=USD")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (active && data?.rates) setRates({ ...USD_TO_LOCAL_FALLBACK, ...data.rates, USD: 1 }); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  function update(field) {
    return (event) => {
      const value = event.target.value;
      setForm((current) => ({ ...current, [field]: value }));
      if (field === "country") {
        const normalized = value.trim().toLowerCase();
        const cc = { india: "IN", bharat: "IN", "भारत": "IN", in: "IN", "united states": "US", usa: "US", "united kingdom": "GB", uk: "GB", canada: "CA", australia: "AU", singapore: "SG", "united arab emirates": "AE", uae: "AE", germany: "DE", france: "FR" }[normalized];
        if (cc && COUNTRY_CURRENCY[cc]) setCurrency(COUNTRY_CURRENCY[cc]);
      }
    };
  }

  async function submitOrder(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const referenceId = `CCTV-INSTALL-${Date.now().toString(36).toUpperCase()}`;
    const address = [form.address, form.city, form.country, form.postalCode].filter(Boolean).join(", ");
    const notes = [
      "Requested service: full CCTV camera installation package",
      "Recording: six months requested; confirm storage capacity and retention setup during site review",
      `Camera quantity: ${form.cameraCount}`,
      form.notes ? `Customer notes: ${form.notes}` : null,
      `Installation site: ${address}`,
    ].filter(Boolean).join("\n");
    const message = [
      "Hello AheadTerra, I submitted a CCTV installation request and completed checkout.",
      `Reference: ${referenceId}`,
      `Service: Full CCTV installation with 6-month recording package · $${PRICE_USD}`,
      `Name: ${form.name}`,
      `Phone: ${form.phone}`,
      `Installation address: ${address}`,
      `Camera count: ${form.cameraCount}`,
      form.notes ? `Notes: ${form.notes}` : null,
    ].filter(Boolean).join("\n");
    const postPayUrl = `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;
    const params = new URLSearchParams({
      amount: String(PRICE_USD),
      ref: referenceId,
      source: "cctv_installation",
      title: "Full CCTV Camera Installation with 6-Month Recording",
      display: `${money(PRICE_USD, "USD")} (~${money(PRICE_USD * (rates[currency] || 1), currency)})`,
      currency,
      next: postPayUrl,
    });
    const checkoutUrl = `/pay/checkout?${params.toString()}`;

    try {
      const response = await fetch(`${API}/api/cctv-installation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          email: form.email,
          country: form.country,
          city: form.city,
          postalCode: form.postalCode,
          address: form.address,
          cameraCount: form.cameraCount,
          packagePriceUsd: PRICE_USD,
          notes,
          sourceUrl: typeof window !== "undefined" ? window.location.href : "",
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.message || result.error || "Unable to save installation request. Please try again.");
      window.location.assign(checkoutUrl);
    } catch (submitError) {
      setError(submitError?.message || "Could not continue to secure checkout.");
      setBusy(false);
    }
  }

  return (
    <main className="at-landing-shell cctv-service-page">
      <section data-cms-section="hero" className="at-landing-banner cctv-service-hero" style={{ position: "relative" }}>
        <RowShareMenu
          url="https://aheadterra.com/cctv-camera-installation"
          title="CCTV Camera Installation with Six-Month Recording"
          description="Request full CCTV camera installation with six-month recording. $30 package; submit your site address for a coverage review."
          image="/images/Ramdarbar7.jpg"
        />
        <p className="at-landing-banner-kicker">CCTV Camera Installation</p>
        <h1 data-cms-field="title" className="at-landing-banner-title">CCTV installation with six-month recording</h1>
        <p data-cms-field="subtitle" className="at-landing-banner-text">Request a full camera installation package for <strong>$30</strong>. Share your installation address and camera needs; we’ll confirm site coverage, compatible equipment, and six-month recording setup.</p>
        <div className="at-landing-banner-actions">
          <a className="at-cta-btn at-cta-primary" href="#cctv-order">Request installation · $30</a>
          <a className="at-cta-btn at-cta-whatsapp" href="https://wa.me/919336254564?text=Hi%2C%20I%27m%20interested%20in%20CCTV%20camera%20installation%20with%20six-month%20recording." target="_blank" rel="noopener noreferrer">WhatsApp us about CCTV installation</a>
        </div>
      </section>

      <section className="cctv-service-showcase">
        <div className="cctv-service-copy">
          <p className="cctv-section-kicker">Installation example</p>
          <h2>Camera installed on an exterior wall</h2>
          <p>Ramdarbar7.jpg shows an example outdoor Wi-Fi camera placement. Submit the property location, preferred camera count, and any coverage concerns so the installation requirements can be reviewed.</p>
          <ul>
            <li>Full CCTV camera installation request</li>
            <li>Six-month recording retention requested</li>
            <li>Site address and camera quantity collected before checkout</li>
            <li>Equipment compatibility and service area confirmed after submission</li>
          </ul>
        </div>
        <img src="/images/Ramdarbar7.jpg" alt="Outdoor security camera installed on an exterior wall, CCTV service example" width="900" height="1600" fetchPriority="high" />
      </section>

      <section className="cctv-price-panel">
        <span>Installation package</span>
        <strong>$30</strong>
        <span>Six-month recording requested · confirm compatible device/storage and site coverage</span>
        <small>Estimate in your local currency: ~{money(PRICE_USD * (rates[currency] || 1), currency)} · checkout charges $30 USD</small>
      </section>

      <section id="cctv-order" className="cctv-order-section">
        <div className="cctv-order-heading">
          <p className="cctv-section-kicker">Installation request & checkout</p>
          <h2>Enter the installation site details</h2>
          <p>We’ll save the request and contact details, then open secure PayPal or Razorpay checkout for the $30 package.</p>
        </div>
        <form className="cctv-order-form" onSubmit={submitOrder}>
          <label>Name<input autoComplete="name" required minLength="2" value={form.name} onChange={update("name")} /></label>
          <label>Phone / WhatsApp<input autoComplete="tel" type="tel" required pattern="[+()\-\s0-9]{7,20}" value={form.phone} onChange={update("phone")} /></label>
          <label>Email (optional)<input autoComplete="email" type="email" value={form.email} onChange={update("email")} /></label>
          <label>Country<input autoComplete="country-name" required value={form.country} onChange={update("country")} /></label>
          <label>City / town<input autoComplete="address-level2" required value={form.city} onChange={update("city")} /></label>
          <label>Postal / ZIP code<input autoComplete="postal-code" required value={form.postalCode} onChange={update("postalCode")} /></label>
          <label className="cctv-field-wide">Full installation address<textarea autoComplete="street-address" required rows="3" value={form.address} onChange={update("address")} /></label>
          <label>Number of cameras<input type="number" min="1" max="32" required value={form.cameraCount} onChange={update("cameraCount")} /></label>
          <label className="cctv-field-wide">Site notes / coverage request<textarea rows="3" maxLength="2000" value={form.notes} onChange={update("notes")} placeholder="Entry points, indoor/outdoor coverage, existing wiring or internet, preferred timing, and any special requirements" /></label>
          <div className="cctv-order-total cctv-field-wide">
            <span>Package price</span><strong>$30 USD</strong><span>Local estimate: ~{money(PRICE_USD * (rates[currency] || 1), currency)}</span>
            <label>Estimate currency<select value={currency} onChange={(event) => setCurrency(event.target.value)}>{Object.keys(USD_TO_LOCAL_FALLBACK).map((code) => <option value={code} key={code}>{code}</option>)}</select></label>
            <small>Local amount is an estimate. Checkout charges exactly $30 USD. Final installation scope and recording storage compatibility must be confirmed for the supplied site.</small>
          </div>
          {error ? <p className="cctv-form-error cctv-field-wide" role="alert">{error}</p> : null}
          <button type="submit" className="cctv-submit-button cctv-field-wide" disabled={busy}>{busy ? "Saving request…" : "Continue to secure checkout · $30"}</button>
          <p className="cctv-form-note cctv-field-wide">Please ensure you are authorized to install cameras at the property and follow applicable privacy and recording laws.</p>
        </form>
      </section>
    </main>
  );
}
