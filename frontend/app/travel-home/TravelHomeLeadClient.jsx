"use client";

import { useEffect, useMemo, useState } from "react";
import { ALL_DESTINATIONS } from "../destinations/destinationData";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";
const WHATSAPP_NUMBER = "919336254564";

const COUNTRY_CODES = [
  ["IN", "India", "+91", "98765 43210"],
  ["US", "United States", "+1", "201 555 0123"],
  ["GB", "United Kingdom", "+44", "7700 900123"],
  ["AE", "United Arab Emirates", "+971", "50 123 4567"],
  ["AU", "Australia", "+61", "412 345 678"],
  ["CA", "Canada", "+1", "416 555 0123"],
  ["NP", "Nepal", "+977", "9801 234567"],
  ["BD", "Bangladesh", "+880", "1712 345678"],
  ["LK", "Sri Lanka", "+94", "77 123 4567"],
  ["SG", "Singapore", "+65", "9123 4567"],
  ["MY", "Malaysia", "+60", "12 345 6789"],
  ["TH", "Thailand", "+66", "81 234 5678"],
  ["DE", "Germany", "+49", "1512 3456789"],
  ["FR", "France", "+33", "6 12 34 56 78"],
  ["IT", "Italy", "+39", "312 345 6789"],
  ["ES", "Spain", "+34", "612 34 56 78"],
  ["NL", "Netherlands", "+31", "6 12345678"],
  ["CH", "Switzerland", "+41", "79 123 45 67"],
  ["NZ", "New Zealand", "+64", "21 123 4567"],
  ["ZA", "South Africa", "+27", "71 123 4567"],
  ["KE", "Kenya", "+254", "712 345678"],
  ["SA", "Saudi Arabia", "+966", "50 123 4567"],
  ["QA", "Qatar", "+974", "3312 3456"],
  ["OM", "Oman", "+968", "9212 3456"],
  ["BH", "Bahrain", "+973", "3600 1234"],
  ["KW", "Kuwait", "+965", "5001 2345"],
  ["JP", "Japan", "+81", "90 1234 5678"],
  ["KR", "South Korea", "+82", "10 1234 5678"],
  ["CN", "China", "+86", "138 0013 8000"],
  ["HK", "Hong Kong", "+852", "5123 4567"],
  ["PH", "Philippines", "+63", "917 123 4567"],
  ["ID", "Indonesia", "+62", "812 3456 7890"],
  ["BR", "Brazil", "+55", "11 91234 5678"],
  ["MX", "Mexico", "+52", "55 1234 5678"],
  ["AR", "Argentina", "+54", "9 11 1234 5678"],
  ["TR", "Türkiye", "+90", "532 123 4567"],
  ["EG", "Egypt", "+20", "100 123 4567"],
];

function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

export default function TravelHomeLeadClient() {
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [origin, setOrigin] = useState("");
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [cityLoading, setCityLoading] = useState(false);
  const [dropLocation, setDropLocation] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const query = origin.trim();
    if (query.length < 2) {
      setCitySuggestions([]);
      setCityLoading(false);
      return;
    }

    let cancelled = false;
    setCitySuggestions([]);
    const timer = setTimeout(async () => {
      setCityLoading(true);
      try {
        let suggestions = [];

        try {
          const photonResponse = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=8&lang=en`, {
            headers: { "Accept-Language": "en" },
            cache: "no-store",
          });
          if (photonResponse.ok) {
            const photonData = await photonResponse.json().catch(() => ({}));
            suggestions = Array.isArray(photonData?.features)
              ? photonData.features
                .map((feature) => {
                  const properties = feature?.properties || {};
                  const city = String(properties.city || properties.name || "").trim();
                  const country = String(properties.country || "").trim();
                  const label = [city, country].filter(Boolean).join(", ");
                  return label ? { label, source: "photon" } : null;
                })
                .filter(Boolean)
                .filter((item, index, items) => items.findIndex((other) => other.label.toLowerCase() === item.label.toLowerCase()) === index)
                .slice(0, 6)
              : [];
          }
        } catch (_photonError) {
          suggestions = [];
        }

        if (!suggestions.length) {
          const response = await fetch(`/api/location-suggest?q=${encodeURIComponent(query)}`, { cache: "no-store" });
          const data = response.ok ? await response.json() : {};
          suggestions = Array.isArray(data?.suggestions) ? data.suggestions.slice(0, 6) : [];
        }

        if (!cancelled) {
          const uniqueSuggestions = suggestions.filter((item, index, items) =>
            items.findIndex((other) => other.label.toLowerCase() === item.label.toLowerCase()) === index
          );
          setCitySuggestions(uniqueSuggestions);
        }
      } catch (_error) {
        if (!cancelled) setCitySuggestions([]);
      } finally {
        if (!cancelled) setCityLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [origin]);

  const selectedCountry = COUNTRY_CODES.find((item) => item[2] === countryCode) || COUNTRY_CODES[0];

  const destinationSuggestions = useMemo(() => {
    const query = dropLocation.trim().toLowerCase();
    if (!query) return ALL_DESTINATIONS.slice(0, 8);
    return ALL_DESTINATIONS
      .filter((item) => [item.name, item.countryName, item.stateOrProvince, item.region]
        .some((value) => String(value || "").toLowerCase().includes(query)))
      .slice(0, 8);
  }, [dropLocation]);

  const validate = () => {
    const cleanName = name.trim();
    const cleanPhone = digitsOnly(phone);
    const cleanOrigin = origin.trim();
    const cleanDropLocation = dropLocation.trim();

    if (cleanName.length < 2) return "Please enter your name.";
    if (cleanPhone.length < 7 || cleanPhone.length > 15) return "Please enter a valid phone / WhatsApp number.";
    if (cleanOrigin.length < 2) return "Please add your starting city.";
    if (cleanDropLocation.length < 2) return "Please add your drop location.";
    return "";
  };

  const buildMessage = () => {
    const fullPhone = `${countryCode} ${phone.trim()}`;
    return [
      "Hello Himanshu, I want to enquire about a trip.",
      `Name: ${name.trim()}`,
      `Phone/WhatsApp: ${fullPhone}`,
      `Starting city: ${origin.trim()}`,
      `Drop location: ${dropLocation.trim()}`,
      `Tentative travel date: ${travelDate || "Not provided"}`,
    ].join("\n");
  };

  const openWhatsApp = () => {
    setError("");
    setNotice("");
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage())}`;
    window.open(href, "_blank", "noopener,noreferrer");
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const cleanName = name.trim();
    const fullPhone = `${countryCode} ${phone.trim()}`;
    const cleanOrigin = origin.trim();
    const cleanDropLocation = dropLocation.trim();
    const message = buildMessage();

    setSubmitting(true);
    try {
      const response = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType: "travel-home-route",
          name: cleanName,
          phone: fullPhone,
          pickup: cleanOrigin,
          drop: cleanDropLocation,
          message,
          sourceUrl: window.location.href,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.message || "Unable to submit right now. Please try again.");
        return;
      }

      setNotice(data?.message || "Thanks! Your travel request has been received.");
      setName("");
      setPhone("");
      setOrigin("");
      setDropLocation("");
      setTravelDate("");
      setCitySuggestions([]);
    } catch (_error) {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="travel-enquiry-form">
      <div className="travel-enquiry-grid">
        <label>
          <span>Name <b>*</b></span>
          <input type="text" required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" />
        </label>

        <fieldset className="travel-enquiry-phone">
          <legend>Phone / WhatsApp <b>*</b></legend>
          <div>
            <select value={countryCode} onChange={(event) => setCountryCode(event.target.value)} aria-label="Country calling code">
              {COUNTRY_CODES.map(([code, country, dial, placeholder]) => (
                <option key={`${code}-${dial}`} value={dial}>{dial} · {country}</option>
              ))}
            </select>
            <input
              type="tel"
              required
              inputMode="tel"
              autoComplete="tel-national"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder={selectedCountry[3]}
              aria-label="Phone or WhatsApp number"
            />
          </div>
        </fieldset>

        <label className="travel-enquiry-autocomplete">
          <span>Starting City <b>*</b></span>
          <input
            type="search"
            required
            value={origin}
            onChange={(event) => setOrigin(event.target.value)}
            placeholder="City, country"
            autoComplete="off"
          />
          {(cityLoading || citySuggestions.length > 0) ? (
            <div className="travel-enquiry-suggestions" role="listbox" aria-label="Starting city suggestions">
              {cityLoading ? <div className="travel-enquiry-suggestion-empty">Searching worldwide cities…</div> : null}
              {citySuggestions.map((item) => (
                <button key={item.label} type="button" role="option" onClick={() => { setOrigin(item.label); setCitySuggestions([]); }}>
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </label>

        <label className="travel-enquiry-autocomplete">
          <span>Drop Location <b>*</b></span>
          <input
            type="search"
            required
            value={dropLocation}
            onChange={(event) => setDropLocation(event.target.value)}
            placeholder="Search destination or country"
            autoComplete="off"
          />
          {dropLocation.trim() && destinationSuggestions.length > 0 ? (
            <div className="travel-enquiry-suggestions" role="listbox" aria-label="Destination suggestions">
              {destinationSuggestions.map((item) => (
                <button key={`${item.country}:${item.slug}`} type="button" role="option" onClick={() => setDropLocation(`${item.name}, ${item.countryName}`)}>
                  <strong>{item.name}</strong>
                  <small>{item.countryName}</small>
                </button>
              ))}
            </div>
          ) : null}
        </label>

        <label>
          <span>Tentative Travel Date</span>
          <input type="date" value={travelDate} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setTravelDate(event.target.value)} />
        </label>
      </div>

      {error ? <div role="alert" className="travel-enquiry-error">{error}</div> : null}
      {notice ? <div role="status" aria-live="polite" className="travel-enquiry-success">{notice}</div> : null}

      <div className="travel-enquiry-actions">
        <button type="submit" disabled={submitting} className="travel-enquiry-submit">
          {submitting ? "Sending enquiry…" : "Send Trip Enquiry"}
        </button>
        <button type="button" onClick={openWhatsApp} className="travel-enquiry-whatsapp-button">
          Send Enquiry on WhatsApp
        </button>
      </div>
    </form>
  );
}
