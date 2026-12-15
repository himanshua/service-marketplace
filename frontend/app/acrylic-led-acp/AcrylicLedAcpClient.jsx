"use client";

import { useEffect, useMemo, useState } from "react";
import { RowShareMenu } from "../components/RowShareMenu";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";

const PRODUCT_OPTIONS = [
  { id: "ramdarbar-led-photo", label: "Custom LED acrylic photo frame / devotional showpiece", price: 10, image: "/images/Ramdarbar1.jpg", size: "Custom photo/display size" },
  { id: "acrylic-acp-tabletop", label: "Acrylic / ACP tabletop display", price: 50, image: "/images/Ramdarbar5.jpg", size: "Custom tabletop display" },
  { id: "acrylic-l-stand-a5", label: "Clear acrylic L-shaped display stand (A5)", price: 5, image: "/images/Ramdarbar6.jpg", size: "A5 size" },
  { id: "acrylic-t-holder-a4", label: "Clear acrylic T-shaped sign holder (A4)", price: 5, image: "/images/Ramdarbar6.jpg", size: "A4 · 8.3 × 11.7 in" },
];

const CURRENCY_BY_COUNTRY = {
  IN: "INR", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", SG: "SGD", AE: "AED",
  DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR", NL: "EUR", IE: "EUR", PT: "EUR",
  BE: "EUR", AT: "EUR", FI: "EUR", GR: "EUR", LU: "EUR", CY: "EUR", MT: "EUR",
};
const FALLBACK_RATES = { USD: 1, INR: 95, EUR: 0.92, GBP: 0.78, CAD: 1.37, AUD: 1.53, SGD: 1.35, AED: 3.67 };

function money(value, currency) {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : undefined, { style: "currency", currency, maximumFractionDigits: currency === "INR" ? 0 : 2 }).format(value);
  } catch {
    return `${currency} ${Number(value).toFixed(2)}`;
  }
}

export default function AcrylicLedAcpClient() {
  const [productId, setProductId] = useState(PRODUCT_OPTIONS[0].id);
  const [quantity, setQuantity] = useState(1);
  const [currency, setCurrency] = useState("INR");
  const [rates, setRates] = useState(FALLBACK_RATES);
  const [form, setForm] = useState({ name: "", email: "", phone: "", country: "", city: "", postalCode: "", address: "", customNote: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selectedProduct = PRODUCT_OPTIONS.find((product) => product.id === productId) || PRODUCT_OPTIONS[0];
  const totalUsd = selectedProduct.price * Math.max(1, Number(quantity) || 1);
  const localEstimate = (rates[currency] || 1) * totalUsd;

  useEffect(() => {
    let cancelled = false;
    fetch("https://ipapi.co/json/")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        const detectedCurrency = CURRENCY_BY_COUNTRY[String(data?.country_code || "").toUpperCase()];
        if (!cancelled && detectedCurrency) setCurrency(detectedCurrency);
      })
      .catch(() => {});

    fetch("https://api.frankfurter.app/latest?from=USD")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!cancelled && data?.rates) setRates({ ...FALLBACK_RATES, ...data.rates, USD: 1 });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const updateField = (field) => (event) => {
    const value = event.target.value;
    setForm((previous) => ({ ...previous, [field]: value }));
    if (field === "country") {
      const normalized = value.trim().toLowerCase();
      const normalizedCountries = {
        india: "IN", bharat: "IN", "भारत": "IN", in: "IN", "united states": "US", usa: "US", "united kingdom": "GB", uk: "GB", britain: "GB",
        canada: "CA", australia: "AU", singapore: "SG", "united arab emirates": "AE", uae: "AE",
        germany: "DE", france: "FR", italy: "IT", spain: "ES", netherlands: "NL", ireland: "IE",
      };
      const countryCode = normalizedCountries[normalized] || "";
      if (countryCode && CURRENCY_BY_COUNTRY[countryCode]) setCurrency(CURRENCY_BY_COUNTRY[countryCode]);
    }
  };

  const postPaymentUrl = useMemo(() => {
    const message = [
      "Hello AheadTerra, I have paid for my acrylic/ACP order.",
      `Product: ${selectedProduct.label}`,
      `Quantity: ${quantity}`,
      `Reference: ACY-${productId.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
      `Name: ${form.name}`,
      `Phone: ${form.phone}`,
      `Address: ${form.address}, ${form.city}, ${form.country}, ${form.postalCode}`,
      form.customNote ? `Customization request: ${form.customNote}` : null,
    ].filter(Boolean).join("\n");
    return `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;
  }, [form, productId, quantity, selectedProduct.label]);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    const referenceId = `ACY-${productId.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
    const checkoutParams = new URLSearchParams({
      amount: String(totalUsd),
      ref: referenceId,
      source: "acrylic_product_order",
      title: `${selectedProduct.label} × ${quantity}`,
      display: `${money(totalUsd, "USD")} (~${money(localEstimate, currency)}) · standard shipping included`,
      currency,
      next: postPaymentUrl,
    });
    const checkoutUrl = `/pay/checkout?${checkoutParams.toString()}`;

    try {
      const response = await fetch(`${API}/api/print-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceId,
          source: "acrylic_led_acp_store",
          fulfillmentType: "physical_print",
          productSlug: productId,
          productName: selectedProduct.label,
          theme: selectedProduct.category || "Custom acrylic and ACP product",
          size: selectedProduct.size,
          frame: "Not applicable",
          paper: "Clear acrylic / ACP as selected",
          customNote: `Quantity: ${quantity}. ${form.customNote}`.trim(),
          customImageStatus: form.customNote ? "Customer described own photo/artwork request; confirm image file after order" : "No custom image request provided",
          printPriceUsd: totalUsd,
          printPriceInrEquivalent: Math.round(totalUsd * (rates.INR || FALLBACK_RATES.INR)),
          shippingRegion: form.country.trim().toLowerCase() === "india" ? "India domestic" : "International",
          shippingMethod: "Free standard shipping",
          shippingEstimateUsd: "0 (included)",
          shippingEstimateInr: "0 (included)",
          shippingDelivery: "Standard shipping; delivery estimate confirmed after order review",
          checkoutUrl,
          customer: { ...form },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || result.error || "Could not save your order details. Please try again.");
      window.location.assign(checkoutUrl);
    } catch (submitError) {
      setError(submitError?.message || "Unable to continue to secure checkout.");
      setBusy(false);
    }
  }

  return (
    <main data-cms-section="hero" className="at-landing-shell acrylic-store-page">
      <section className="at-landing-banner acrylic-store-hero" style={{ position: "relative" }}>
        <RowShareMenu
          url="https://aheadterra.com/acrylic-led-acp"
          title="Custom Acrylic LED Photo Frames, Sign Holders & ACP Displays"
          description="Custom acrylic photo frames, LED boards, sign holders, cutting, bending, and ACP tabletop work."
          image="/images/Ramdarbar3.jpg"
        />
        <p className="at-landing-banner-kicker">Custom Acrylic · LED · ACP</p>
        <h1 data-cms-field="title" className="at-landing-banner-title">Acrylic LED photo frames, devotional showpieces, sign holders & ACP displays</h1>
        <p data-cms-field="subtitle" className="at-landing-banner-text">
          Order a custom illuminated photo or deity display, a tabletop acrylic/ACP display, or a clear sign stand. Add your delivery address and pay securely online.
        </p>
        <div className="at-landing-banner-actions">
          <a className="at-cta-btn at-cta-primary" href="#acrylic-order">Choose product & order</a>
          <a className="at-cta-btn at-cta-whatsapp" href="https://wa.me/919336254564?text=Hi%2C%20I%27m%20interested%20in%20custom%20acrylic%20LED%20or%20ACP%20products." target="_blank" rel="noopener noreferrer">WhatsApp us about acrylic / ACP</a>
          <a className="at-cta-btn at-cta-secondary" href="/diwali-backlit-acrylic">Explore Diwali backlit acrylic decor</a>
        </div>
      </section>

      <section className="acrylic-intro-card">
        <div>
          <p className="acrylic-section-kicker">Made to display</p>
          <h2>Personalized acrylic craft, LED displays and ACP work</h2>
          <p>Services include custom acrylic photo frames, illuminated LED boards, acrylic signboards, acrylic cutting and bending, clear menu/sign holders, and ACP tabletop tasks. Ram Darbar images are product examples; request your own photograph, artwork, or deity image in the order note.</p>
          <p className="acrylic-shipping-note"><strong>Standard shipping included:</strong> India domestic and international destinations, subject to delivery-area serviceability. Import duties or local taxes, if charged by destination customs, are not included. Confirm any special delivery timing after submitting the order.</p>
        </div>
        <img src="/images/Ramdarbar3.jpg" alt="Clear acrylic LED Ram Darbar devotional photo display example" width="1200" height="1600" loading="eager" />
      </section>

      <section className="acrylic-examples-section" aria-labelledby="acrylic-examples-heading">
        <div className="acrylic-section-heading">
          <p className="acrylic-section-kicker">Product examples</p>
          <h2 id="acrylic-examples-heading">Acrylic and ACP products</h2>
          <p>Choose a listed product below, or ask about a different image, size, acrylic photo frame, LED board, signboard, cutting, or bending project.</p>
        </div>
        <div className="acrylic-example-grid">
          {[
            { image: "/images/Ramdarbar1.jpg", alt: "Illuminated acrylic Ram Darbar photo showpiece example", title: "LED devotional acrylic showpiece" },
            { image: "/images/Ramdarbar2.jpg", alt: "LED-lit custom acrylic devotional photo display", title: "Custom image with LED lighting" },
            { image: "/images/Ramdarbar3.jpg", alt: "Clear acrylic case with Ram Darbar artwork", title: "Clear acrylic display case" },
            { image: "/images/Ramdarbar4.jpg", alt: "Acrylic devotional photo frame with LED base", title: "Acrylic photo frame with LED base" },
            { image: "/images/Ramdarbar5.jpg", alt: "Acrylic and ACP tabletop counter display example", title: "Tabletop acrylic / ACP task · $50" },
            { image: "/images/Ramdarbar6.jpg", alt: "Clear A4 acrylic T-shaped tabletop sign holder", title: "Clear acrylic sign holder example" },
          ].map((example) => (
            <article className="acrylic-example-card" key={example.image}>
              <img src={example.image} alt={example.alt} width="680" height="900" loading="lazy" />
              <h3>{example.title}</h3>
            </article>
          ))}
        </div>
      </section>

      <section className="acrylic-priced-services" aria-label="Acrylic service options">
        <article><strong>$10 each</strong><span>Custom LED acrylic photo frame / devotional showpiece</span></article>
        <article><strong>$50 each</strong><span>Tabletop acrylic / ACP display task shown in Ramdarbar5.jpg</span></article>
        <article><strong>$5 each</strong><span>A5 L-shaped acrylic stand or A4 T-shaped acrylic sign holder</span></article>
        <article><strong>Custom quote</strong><span>Acrylic signboards, LED boards, photo frames, cutting, bending, and other ACP work</span></article>
      </section>

      <section className="acrylic-order-section" id="acrylic-order" aria-labelledby="acrylic-order-title">
        <div className="acrylic-order-heading">
          <p className="acrylic-section-kicker">Order with shipping details</p>
          <h2 id="acrylic-order-title">Choose your acrylic product</h2>
          <p>Enter your shipping address and preferred image/design request. We save the order details, then send you to secure PayPal or Razorpay checkout.</p>
        </div>
        <form className="acrylic-order-form" onSubmit={handleSubmit}>
          <label className="acrylic-field acrylic-field-full">
            Product
            <select value={productId} onChange={(event) => setProductId(event.target.value)}>
              {PRODUCT_OPTIONS.map((product) => <option value={product.id} key={product.id}>{product.label} — ${product.price} each</option>)}
            </select>
          </label>
          <div className="acrylic-selected-product">
            <img src={selectedProduct.image} alt={selectedProduct.label} width="120" height="120" />
            <div><strong>{selectedProduct.label}</strong><span>{selectedProduct.size} · ${selectedProduct.price} per piece · Free standard shipping</span></div>
          </div>
          <label className="acrylic-field">
            Quantity
            <input type="number" min="1" max="20" required value={quantity} onChange={(event) => setQuantity(Math.min(20, Math.max(1, Number(event.target.value) || 1)))} />
          </label>
          <label className="acrylic-field">
            Your name
            <input autoComplete="name" required minLength="2" value={form.name} onChange={updateField("name")} />
          </label>
          <label className="acrylic-field">
            Phone / WhatsApp
            <input autoComplete="tel" type="tel" required pattern="[+()\-\s0-9]{7,20}" value={form.phone} onChange={updateField("phone")} />
          </label>
          <label className="acrylic-field">
            Email (optional)
            <input autoComplete="email" type="email" value={form.email} onChange={updateField("email")} />
          </label>
          <label className="acrylic-field">
            Country
            <input autoComplete="country-name" required value={form.country} onChange={updateField("country")} placeholder="India or your country" />
          </label>
          <label className="acrylic-field">
            City / town
            <input autoComplete="address-level2" required value={form.city} onChange={updateField("city")} />
          </label>
          <label className="acrylic-field">
            Postal / ZIP code
            <input autoComplete="postal-code" required value={form.postalCode} onChange={updateField("postalCode")} />
          </label>
          <label className="acrylic-field acrylic-field-full">
            Full shipping address
            <textarea autoComplete="street-address" required rows="3" value={form.address} onChange={updateField("address")} placeholder="House / flat, street, area, state / province" />
          </label>
          <label className="acrylic-field acrylic-field-full">
            Custom photo, deity image, text, or acrylic/ACP request
            <textarea rows="4" maxLength="1000" value={form.customNote} onChange={updateField("customNote")} placeholder="Describe the photo or deity image you want, lighting / size preferences, or custom signboard, cutting, bending, LED board or ACP requirements. We will confirm file submission and production details after order." />
          </label>
          <div className="acrylic-total-card acrylic-field-full">
            <div><span>Product total</span><strong>{money(totalUsd, "USD")}</strong></div>
            <div><span>Estimated local equivalent</span><strong>~{money(localEstimate, currency)}</strong></div>
            <div><span>Standard shipping</span><strong>FREE</strong></div>
            <label>Estimate currency
              <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
                {Object.keys(FALLBACK_RATES).map((code) => <option key={code} value={code}>{code}</option>)}
              </select>
            </label>
            <small>Local equivalent is an estimate using current/fallback exchange rates. Secure checkout charges the displayed USD product total; destination customs duties or taxes, if applicable, are not included.</small>
          </div>
          {error ? <p className="acrylic-order-error acrylic-field-full" role="alert">{error}</p> : null}
          <button className="acrylic-order-submit acrylic-field-full" type="submit" disabled={busy}>
            {busy ? "Saving order…" : `Continue to payment · ${money(totalUsd, "USD")}`}
          </button>
          <p className="acrylic-payment-note acrylic-field-full">PayPal and Razorpay card checkout are available on the next step. Your order address and request are saved for fulfillment.</p>
        </form>
      </section>
    </main>
  );
}