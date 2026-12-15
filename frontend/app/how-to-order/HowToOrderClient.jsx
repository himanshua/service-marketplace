"use client";
// filepath: c:\Users\Dell\Documents\ServiceMarketplace\frontend\app\how-to-order\HowToOrderClient.jsx
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import "../profile/profile.css";
import "../globals.css";
import { useEffect, useState } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";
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

const TIMEZONE_TO_CURRENCY = {
  "Asia/Kolkata": "INR",
  "Europe/London": "GBP",
  "Europe/Berlin": "EUR",
  "Europe/Paris": "EUR",
  "America/New_York": "USD",
  "America/Chicago": "USD",
  "America/Denver": "USD",
  "America/Los_Angeles": "USD",
  "America/Toronto": "CAD",
  "Australia/Sydney": "AUD",
  "Asia/Singapore": "SGD",
  "Asia/Dubai": "AED",
};

function formatMoney(amount, currency) {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(safeAmount);
}

function detectCurrencyFromLocale() {
  if (typeof navigator === "undefined") return "USD";
  const locale = navigator.language || "";
  const region = locale.includes("-") ? locale.split("-")[1].toUpperCase() : "";
  return REGION_TO_CURRENCY[region] || "USD";
}

function detectCurrencyFromTimezone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return TIMEZONE_TO_CURRENCY[tz] || "USD";
  } catch {
    return "USD";
  }
}

function detectCurrencyFromOffset() {
  try {
    const offsetMinutes = new Date().getTimezoneOffset();
    if (offsetMinutes === -330) return "INR";
    if (offsetMinutes === 0) return "USD";
  } catch {
    return "USD";
  }

  return "USD";
}

async function detectCurrencyFromLocation() {
  if (typeof window === "undefined") return "USD";

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1800);
    const response = await fetch("https://ipapi.co/json/", {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const countryCode = String(data?.country_code || "").toUpperCase();
      const timezone = String(data?.timezone || "");
      const currencyCode = String(data?.currency || "").toUpperCase();

      if (countryCode && countryCode !== "GB" && REGION_TO_CURRENCY[countryCode]) {
        return REGION_TO_CURRENCY[countryCode];
      }

      if (countryCode === "GB") {
        return "GBP";
      }

      if (CURRENCY_OPTIONS.includes(currencyCode) && currencyCode !== "GBP") {
        return currencyCode;
      }

      if (currencyCode === "GBP" && timezone.includes("London")) {
        return "GBP";
      }
    }
  } catch {
    // Continue with local fallbacks.
  }

  const localeCurrency = detectCurrencyFromLocale();
  if (localeCurrency !== "USD" && localeCurrency !== "GBP") return localeCurrency;

  const timezoneCurrency = detectCurrencyFromTimezone();
  if (timezoneCurrency !== "GBP") return timezoneCurrency;

  const offsetCurrency = detectCurrencyFromOffset();
  if (offsetCurrency !== "USD") return offsetCurrency;

  const localeRegion = typeof navigator !== "undefined" && navigator.language && navigator.language.includes("-")
    ? navigator.language.split("-")[1].toUpperCase()
    : "";

  if (localeRegion === "GB") return "GBP";

  return "USD";
}

function HomeRow({ label, imgSrc, imgAlt, imgStyle = {}, children }) {
  return (
    <div
      style={{
        display: "flex",
        borderBottom: "2px solid #bdbdbd",
        alignItems: "stretch",
        minHeight: 250,
      }}
    >
      <div className="home-image-col">
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            width: "100%",
          }}
        >
          {label && <span style={{ marginBottom: 8, fontWeight: 600 }}>{label}</span>}
          <img
            src={imgSrc}
            alt={imgAlt}
            className="home-hero-image"
            style={{
              borderRadius: "12px",
              width: "100%",
              maxWidth: 340,
              height: 260,
              maxHeight: 260,
              objectFit: "contain",
              background: "#fff",
              display: "block",
              margin: "0 auto",
              ...imgStyle,
            }}
          />
        </div>
      </div>
      <div
        className="home-content-col"
        style={{
          flex: 1,
          padding: "18px 24px",
          boxSizing: "border-box",
          background: "#fff",
          color: "#111827",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        {children}
      </div>
    </div>
  );
}

const PaypalForm = () => {
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState("paypal");
  const [referenceId, setReferenceId] = useState("");
  const [budgetUsd, setBudgetUsd] = useState(51);
  const [localCurrency, setLocalCurrency] = useState("USD");
  const [usdToCurrency, setUsdToCurrency] = useState(USD_TO_CURRENCY_FALLBACK);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [birthPlaceSuggestions, setBirthPlaceSuggestions] = useState([]);
  const [questions, setQuestions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    async function detectLocalCurrency() {
      const detected = await detectCurrencyFromLocation();
      if (!active) return;
      setLocalCurrency(detected);
    }

    detectLocalCurrency();
    return () => {
      active = false;
    };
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

  useEffect(() => {
    const query = birthPlace.trim();
    if (query.length < 3) {
      setBirthPlaceSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q=${encodeURIComponent(query)}`,
          {
            headers: {
              Accept: "application/json",
            },
          }
        );
        if (!response.ok || cancelled) return;
        const data = await response.json();
        if (cancelled || !Array.isArray(data)) return;

        const options = data
          .map((item) => String(item?.display_name || "").trim())
          .filter(Boolean)
          .slice(0, 6);
        setBirthPlaceSuggestions(options);
      } catch {
        if (!cancelled) setBirthPlaceSuggestions([]);
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [birthPlace]);

  const rate = usdToCurrency[localCurrency] || 1;
  const localEstimate = Number(budgetUsd) * rate;
  const budgetOptions = [
    { amount: 21, label: "Quick Clarity" },
    { amount: 51, label: "Marriage Blueprint (Most Popular)" },
    { amount: 101, label: "Complete Roadmap" },
  ];

  const handlePaymentRedirect = (preferredRef = "") => {
    const safePreferredRef = String(preferredRef || "").trim();
    const safeStateRef = String(referenceId || "").trim();
    const ref = safePreferredRef || safeStateRef || `AT-HOWTO-${Date.now()}`;
    const params = new URLSearchParams({
      amount: String(budgetUsd),
      ref,
      source: "how_to_order_form",
      title: "How To Order Consultation",
      display: `${formatMoney(Number(budgetUsd), "USD")} (~${formatMoney(localEstimate, localCurrency)})`,
      currency: localCurrency,
    });

    if (paymentMethod === "razorpay") {
      window.location.assign(`/pay/checkout?${params.toString()}`);
      return;
    }

    window.location.assign(`/pay/paypal?${params.toString()}`);
  };

  const handleSubmitAndPay = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage("");
    setIsSuccess(false);

    try {
      const response = await fetch(`${API_BASE_URL}/api/paypal-consultation`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          paymentDate,
          paymentMethod,
          referenceId,
          budgetUsd,
          localCurrency,
          localEstimate,
          name,
          email,
          birthDate,
          birthTime,
          birthPlace,
          questions,
          sourceUrl: window.location.href,
        }),
      });

      let data = {};
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = { message: text || "Server returned a non-JSON response." };
      }

      if (response.ok) {
        const serverRef = String(data.referenceId || "").trim();
        if (serverRef) {
          setReferenceId(serverRef);
        }
        setMessage("Details saved. Redirecting to payment...");
        setIsSuccess(true);
        handlePaymentRedirect(serverRef);
      } else {
        setMessage(data.message || "An error occurred while submitting your request.");
        setIsSuccess(false);
      }
    } catch (error) {
      setMessage("An error occurred while submitting your request.");
      setIsSuccess(false);
      console.error("Error submitting form:", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        marginTop: 20,
        border: "1px solid #dbeafe",
        borderRadius: 16,
        background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
        boxShadow: "0 12px 28px rgba(15, 23, 42, 0.08)",
        padding: 16,
      }}
    >
      <div
        style={{
          marginBottom: 12,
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
            animation: "howToOrderTrustTicker 26s linear infinite",
          }}
        >
          Industry-standard trust: gateway IDs + unique reference ID + email receipts + clear policy links.
        </div>
      </div>

      <form onSubmit={handleSubmitAndPay}>
      <div style={{ marginBottom: 12, color: "#0f172a", fontWeight: 800, fontSize: 16 }}>Consultation Intake Form</div>

      {message && (
        <div
          style={{
            marginBottom: 12,
            color: isSuccess ? "#166534" : "#b91c1c",
            background: isSuccess ? "#f0fdf4" : "#fef2f2",
            border: `1px solid ${isSuccess ? "#86efac" : "#fecaca"}`,
            borderRadius: 10,
            padding: "10px 12px",
            fontWeight: 700,
          }}
        >
          {message}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
          marginBottom: 10,
        }}
      >
        <div>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Payment Date</label>
          <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} required style={inputStyle} />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Payment Method</label>
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} required style={inputStyle}>
            <option value="paypal">PayPal</option>
            <option value="razorpay">Razorpay</option>
          </select>
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Payment Reference (optional)</label>
          <input
            type="text"
            value={referenceId}
            onChange={(e) => setReferenceId(e.target.value.toUpperCase())}
            placeholder="Auto-generated on submit if left blank"
            style={inputStyle}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Budget (USD)</label>
          <select value={budgetUsd} onChange={(e) => setBudgetUsd(Number(e.target.value))} required style={inputStyle}>
            {budgetOptions.map((option) => (
              <option key={option.amount} value={option.amount}>
                {option.label} {formatMoney(option.amount, "USD")} (~{formatMoney(option.amount * rate, localCurrency)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Local Currency</label>
          <select value={localCurrency} onChange={(e) => setLocalCurrency(e.target.value)} required style={inputStyle}>
            {CURRENCY_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required style={inputStyle} />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={inputStyle} />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Birth Date</label>
          <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required style={inputStyle} />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Birth Time</label>
          <input type="time" value={birthTime} onChange={(e) => setBirthTime(e.target.value)} required style={inputStyle} />
        </div>

        <div style={{ gridColumn: "1 / -1" }}>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Birth Place</label>
          <input
            type="text"
            value={birthPlace}
            onChange={(e) => setBirthPlace(e.target.value)}
            required
            list="birth-place-suggestions"
            placeholder="Start typing city/town/village"
            autoComplete="off"
            style={inputStyle}
          />
          <datalist id="birth-place-suggestions">
            {birthPlaceSuggestions.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </div>

        <div style={{ gridColumn: "1 / -1" }}>
          <label style={{ display: "block", marginBottom: 6, color: "#0f172a", fontWeight: 700 }}>Questions</label>
          <textarea value={questions} onChange={(e) => setQuestions(e.target.value)} required style={{ ...inputStyle, minHeight: 120, resize: "vertical" }} />
        </div>
      </div>

      <div
        style={{
          marginBottom: 14,
          color: "#1d4ed8",
          fontWeight: 800,
          border: "1px solid #bfdbfe",
          background: "#eff6ff",
          borderRadius: 10,
          padding: "10px 12px",
        }}
      >
        Approx local amount: {formatMoney(localEstimate, localCurrency)}
      </div>

      <div
        style={{
          marginBottom: 14,
          border: "1px solid #d1fae5",
          background: "#ecfdf5",
          borderRadius: 10,
          padding: "10px 12px",
        }}
      >
        <div style={{ color: "#065f46", fontWeight: 800, marginBottom: 6 }}>Industry-standard trust setup</div>
        <p style={{ margin: "0 0 6px", color: "#065f46", lineHeight: 1.55, fontSize: 13 }}>
          Official PayPal/Razorpay gateway IDs and your unique internal reference ID are recorded and shared for tracking.
        </p>
        <p style={{ margin: 0, color: "#065f46", lineHeight: 1.55, fontSize: 13 }}>
          Consistent receipts are sent by email for follow-up and verification.
        </p>
        <p style={{ margin: "6px 0 0", color: "#065f46", lineHeight: 1.55, fontSize: 13 }}>
          Support:
          {" "}
          <a href="mailto:himanshu@aheadterra.com" style={{ color: "#065f46", fontWeight: 700, textDecoration: "underline" }}>Our Support</a>
          {" | "}
          <a href="https://www.paypal.com/smarthelp/home" target="_blank" rel="noopener noreferrer" style={{ color: "#065f46", fontWeight: 700, textDecoration: "underline" }}>PayPal Support</a>
          {" | "}
          <a href="https://razorpay.com/support" target="_blank" rel="noopener noreferrer" style={{ color: "#065f46", fontWeight: 700, textDecoration: "underline" }}>Razorpay Support</a>
        </p>
        <div style={{ marginTop: 8, fontSize: 12, color: "#0f766e", fontWeight: 700 }}>
          Policies:
          {" "}
          <a href="https://astro.aheadterra.com/terms" target="_blank" rel="noopener noreferrer" style={{ color: "#0f766e", fontWeight: 700 }}>Terms</a>
          {" | "}
          <a href="https://astro.aheadterra.com/refund-policy" target="_blank" rel="noopener noreferrer" style={{ color: "#0f766e", fontWeight: 700 }}>Refund</a>
          {" | "}
          <a href="https://astro.aheadterra.com/cancellation-policy" target="_blank" rel="noopener noreferrer" style={{ color: "#0f766e", fontWeight: 700 }}>Cancellation</a>
          {" | "}
          <a href="https://astro.aheadterra.com/privacy-policy" target="_blank" rel="noopener noreferrer" style={{ color: "#0f766e", fontWeight: 700 }}>Privacy</a>
        </div>
      </div>

      <div
        style={{
          marginBottom: 14,
          border: "1px solid #fde68a",
          background: "#fffbeb",
          borderRadius: 10,
          padding: "10px 12px",
        }}
      >
        <div style={{ color: "#92400e", fontWeight: 800, marginBottom: 6 }}>How clients stay assured and avoid payment loss</div>
        <p style={{ margin: "0 0 6px", color: "#92400e", lineHeight: 1.55, fontSize: 13 }}>
          Keep your reference ID + gateway ID and use the same email in payment and this form.
        </p>
        <p style={{ margin: 0, color: "#7c2d12", lineHeight: 1.55, fontSize: 13, fontWeight: 700 }}>
          Captured payments are traceable and auditable, so issues can be resolved without losing your payment.
        </p>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button type="submit" disabled={submitting} style={primaryButtonStyle}>
          {submitting ? "Saving details..." : "Proceed to Payment"}
        </button>
      </div>
      </form>

      <style>{`
        @keyframes howToOrderTrustTicker {
          0% { transform: translateX(6%); }
          100% { transform: translateX(-88%); }
        }

        @media (max-width: 760px) {
          @keyframes howToOrderTrustTicker {
            0% { transform: translateX(10%); }
            100% { transform: translateX(-120%); }
          }
        }
      `}</style>
    </div>
  );
};

const inputStyle = {
  width: "100%",
  border: "1px solid #cbd5e1",
  borderRadius: 10,
  padding: "10px 12px",
  background: "#fff",
  color: "#0f172a",
  boxSizing: "border-box",
};

const primaryButtonStyle = {
  border: "none",
  borderRadius: 10,
  background: "linear-gradient(90deg, #1d4ed8 0%, #2563eb 100%)",
  color: "#fff",
  padding: "10px 16px",
  fontWeight: 800,
  cursor: "pointer",
};

const secondaryButtonStyle = {
  border: "1px solid #93c5fd",
  borderRadius: 10,
  background: "#eff6ff",
  color: "#1e3a8a",
  padding: "10px 16px",
  fontWeight: 700,
  cursor: "pointer",
};


export default function HowToOrderClient() {
  const router = useRouter();
  const { status } = useSession();
  const isLoggedIn = status === "authenticated";

  const openAuth = (mode) => {
    if (mode === "google") signIn("google", { callbackUrl: "/services" });
    else router.push(mode === "login" ? "/login?redirect=/services" : "/signup?redirect=/services");
  };

  const AuthCta = ({ isLoggedIn, openAuth }) => (
    <>
      {!isLoggedIn && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 24, maxWidth: 360 }}>
          <button className="profile-btn profile-btn-google-blue" onClick={() => openAuth("google")}>
            <img src="https://developers.google.com/identity/images/g-logo.png" alt="" className="profile-google-logo" />
            Continue with Google
          </button>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="profile-btn profile-btn-outline" style={{ flex: 1 }} onClick={() => openAuth("login")}>
              Log in
            </button>
            <button className="profile-btn profile-btn-outline" style={{ flex: 1 }} onClick={() => openAuth("signup")}>
              Sign up
            </button>
          </div>
        </div>
      )}
    </>
  );

  return (
    <main data-cms-section="hero" className="profile-main home-main" style={{ color: "#111827" }}>
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow
          imgSrc="/images/Himanshu-Tiwari1.jpg"
          imgAlt="Himanshu Tiwari"
          imgStyle={{
            width: "100%",
            maxWidth: 546,
            height: '416px',
            maxHeight: '416px',
            objectFit: 'contain',
            borderRadius: '12px',
            background: '#fff',
            display: 'block',
            margin: '0 auto',
          }}
        >
          <div style={{ display: "flex", justifyContent: "flex-start", width: "100%", marginBottom: 12 }}>
            <img
              src="/images/reading.jpg"
              alt="How to order"
              style={{
                width: 160,
                maxWidth: "40%",
                height: "auto",
                borderRadius: 12,
                objectFit: "contain",
                background: "#fff",
                display: "block",
                float: 'left',
                marginRight: 12,
              }}
            />
          </div>
          <h1 data-cms-field="title" style={{ marginBottom: 8 }}>Request your Jyotishavidya Reading</h1>
          <section style={{ marginTop: 12, border: "1px solid #d9e8ff", borderRadius: 12, padding: 14, background: "#f4f8ff" }}>
            <div style={{ fontWeight: 900, color: "#0d366e", marginBottom: 6 }}>Nebula clients</div>
            <div style={{ color: "#111827", lineHeight: 1.65 }}>
              If you knew me as <strong>Astrobhai</strong> on Nebula, you can now chat with me directly here: {" "}
              <a href="/astrobhai" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>
                aheadterra.com/astrobhai
              </a>
              .
            </div>
          </section>
          <p style={{ color: "#111827", lineHeight: 1.6 }}>
            Follow the steps, complete the payment, and receive your Jyotish Vidya reading through Dropbox, email, and on dashboard/home page of your AheadTerra account.
          </p>
          <section style={{ marginTop: 18 }}>
            <h2>Required information</h2>
            <ul style={{ paddingLeft: 20, lineHeight: 1.7 }}>
              <li><strong>BIRTH-DATE</strong> - format DD-MMM-YYYY - example: 24-Apr-2001</li>
              <li>
                <strong>BIRTH-TIME</strong> - format HH:MM please mention AM or PM * Please mention the time in am/pm AND in 24-hr format
                (example: 8:20pm = 20:20) Yes it's redundant but using both formats helps to reduce mistakes :)) Time must be accurate to the minute.
                Ideally, when possible, birth time should be known from an official birth certificate.
              </li>
              <li>
                <strong>BIRTH-PLACE</strong> name of your city, town, or village * AND its Google coordinates (example: Bengaluru, Karnataka, India 12°59′N 77°35′E )
              </li>
              <li>
                Five-to-ten questions that you would like to have answered from a Jyotisha perspective. Please take some time to compose reflective, thoughtful questions.
                Questions should be as free of self-criticism as possible, specific, and meaningful for you.
              </li>
            </ul>
          </section>
          <section style={{ marginTop: 18 }}>
            <h2>Booking Checklist</h2>
            <ol style={{ paddingLeft: 20, lineHeight: 1.7 }}>
              <li><strong>Birth details</strong> – name, gender, DD-MMM-YYYY, exact time (AM/PM + 24 hr), birthplace + Google coordinates.</li>
              <li><strong>Life questions</strong> – 5–10 reflective questions covering relationships, vocation, health, dharma, or travel decisions.</li>
              <li><strong>Preferred delivery style</strong> – audio (MP3) or video plus PDF charts.</li>
              <li><strong>Dropbox, email or download from your AheadTerra Dashboard</strong> – address where you want the final link shared.</li>
            </ol>
          </section>
          <section style={{ marginTop: 22 }}>
            <h2>Payment & Delivery</h2>
            <ul style={{ paddingLeft: 20, lineHeight: 1.6 }}>
              <li>Payments are processed via <a href="https://www.fiverr.com/himanshutiwari" target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>Fiverr</a> or custom PayPal invoice (details shared in chat).</li>
              <li>Send $50 on Paypal for your consulatation related to Astrology, tarot. <a href="https://www.paypal.com/paypalme/himanshutiwari" target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>Pay with Paypal</a></li>
              <li>Turnaround ≈ 2–3 business days unless otherwise noted in the Services calendar.</li>
              <li>Dropbox folder includes MP3/video lecture + Vimshottari dasha timeline PDF.</li>
              <li>One follow-up clarification is included (email or short MP3).</li>
            </ul>
             <p>After PayPal or Razorpay payment, fill this form. I will send your report ASAP.</p>
            <PaypalForm />
          </section>
          <section style={{ marginTop: 22, border: "1px solid #d9e8ff", borderRadius: 12, padding: 18, background: "#f4f8ff" }}>
            <h3 style={{ marginBottom: 10, color: "#0d366e" }}>Before you send questions</h3>
            <p style={{ marginBottom: 8 }}>
              Review the Jyotisha etiquette: no blame, no self-criticism—state the situation, the decision window, and what outcome you hope to understand.
            </p>
            <p style={{ marginBottom: 12 }}>
              Need scheduling confirmation? Email{" "}
              <a href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2", textDecoration: "underline" }}>
                Email to Himanshu
              </a>.
            </p>
            <p style={{ fontSize: 14, color: "#111827" }}>
              As per Barbara from{" "}
              <a
                href="https://barbarapijan.com/bpa/payment_Jyotisha_services.htm"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#1976d2", textDecoration: "underline" }}
              >
                BarbaraPijan.com
              </a>
              : precise questions make for precise Jyotisha answers.
            </p>
          </section>
          <section style={{ marginTop: 24 }}>
            <h2>After you order</h2>
            <ul style={{ paddingLeft: 20, lineHeight: 1.6 }}>
              <li>You’ll receive a confirmation in chat plus the estimated delivery window.</li>
              <li>Dropbox notification arrives when the lecture + PDF are uploaded.</li>
              <li>Use the same thread for your one clarification question within 14 days.</li>
            </ul>
          </section>
          <section style={{ marginTop: 24 }}>
            <h2>How it works</h2>
            <ul style={{ paddingLeft: 20, lineHeight: 1.6 }}>
              <li>After log in you will see Services page of Himanshu, click on Start Chat button of any expert.</li>
              <li>Type the required details above, click send, complete the payment, and your reading will be prepared and sent to you. Best Wishes!</li>
            </ul>
          </section>
          <AuthCta isLoggedIn={isLoggedIn} openAuth={openAuth} />
        </HomeRow>
        <HomeRow
          label="Traditional Vedic Gemstone Recommendation"
          imgSrc="/images/reading.jpg"
          imgAlt="Navaratna gemstones"
        >
          <h2>Gemstone & Remedial Guidance</h2>
          <p>
            Receive a Navaratna-based prescription aligned with your dashā and bhukti periods, covering the metal, carat weight, and mantra activation steps.
          </p>
          <ul style={{ paddingLeft: 20 }}>
            <li>Identifies benefic/detriment planets before recommending a gem.</li>
            <li>Explains why the remedy supports your current karmic cycle.</li>
            <li>Includes wear schedule and purification ritual.</li>
          </ul>
          <AuthCta isLoggedIn={isLoggedIn} openAuth={openAuth} />
        </HomeRow>
        <HomeRow
          label="Muhurta & Life Planning"
          imgSrc="/images/reading.jpg"
          imgAlt="Muhurta planning"
        >
          <h2>Choose the right launch window</h2>
          <p>Outline your event, wedding, or product launch and get a shortlist of auspicious start times.</p>
          <p>
            Like learn{" "}
            <a
              href="https://komilla.com/lib-pushkara-part-two.html"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#1976d2", textDecoration: "underline" }}
            >
              Pushkara Navamsa
            </a>
          </p>
          <AuthCta isLoggedIn={isLoggedIn} openAuth={openAuth} />
        </HomeRow>
        <HomeRow
          label="Relationship Compatibility"
          imgSrc="/images/reading.jpg"
          imgAlt="Compatibility charts"
        >
          <h2>Synastry & Guna Milan brief</h2>
          <p>Upload both birth packets to receive a combined PDF + MP3 covering guna scores, dashā overlaps, and remedial advice.</p>
          <AuthCta isLoggedIn={isLoggedIn} openAuth={openAuth} />
        </HomeRow>
      </div>
    </main>
  );
}