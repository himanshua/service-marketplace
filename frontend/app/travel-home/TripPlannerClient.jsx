"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ALL_DESTINATIONS } from "../destinations/destinationData";

// Editable fallback pricing defaults. Base figures are configurable here; no destination record is changed.
export const TRIP_PRICING_CONFIG = {
  remoteAdjustmentInr: 1500,
  regions: {
    Lucknow: { Solo: 4000, Couple: 4600, "Family with Kids": 5000, "Senior Citizens": 4600, "Friends/Group": 5400, "International Guest": 5000 },
    "Other India": { Solo: 5000, Couple: 5750, "Family with Kids": 6250, "Senior Citizens": 5750, "Friends/Group": 6750, "International Guest": 6250 },
    Nepal: { Solo: 6000, Couple: 6900, "Family with Kids": 7500, "Senior Citizens": 6900, "Friends/Group": 8100, "International Guest": 7500 },
    Hill: { Solo: 6000, Couple: 6900, "Family with Kids": 7500, "Senior Citizens": 6900, "Friends/Group": 8100, "International Guest": 7500 },
  },
};

const GROUP_TYPES = ["Solo", "Couple", "Family with Kids", "Senior Citizens", "Friends/Group", "International Guest"];

const HILL_DESTINATION_SLUGS = new Set([
  "shimla", "manali", "dharamshala", "dalhousie", "spiti-valley", "kasol", "nainital", "mussoorie", "kedarnath", "badrinath", "auli", "rishikesh", "haridwar", "leh", "nubra-valley", "pangong-lake", "kargil", "tso-moriri", "munnar", "ooty", "coorg", "nagarkot", "pokhara", "annapurna", "mustang", "rara-lake", "dolpo", "shey-phoksundo",
]);

const REMOTE_DESTINATION_SLUGS = new Set([
  "spiti-valley", "sonamarg", "kedarnath", "badrinath", "auli", "leh", "nubra-valley", "pangong-lake", "kargil", "tso-moriri", "mount-everest", "gosaikunda", "annapurna", "mustang", "rara-lake", "jumla", "sinja", "dolpo", "shey-phoksundo", "khaptad", "bajhang", "mahakali", "badimalika",
]);

function buildDayOutline(destination, days) {
  const safeDays = Math.max(1, Math.min(15, Number(days) || 1));
  const name = String(destination?.name || destination || "Custom destination");

  return Array.from({ length: safeDays }, (_, index) => {
    const day = index + 1;
    if (index === 0) return `Day ${day}: Arrival, orientation and first ${name} experience`;
    if (index === 1) return `Day ${day}: ${name} heritage, culture or nature circuit`;
    if (index === safeDays - 1) return `Day ${day}: Flexible buffer, shopping or family rest, and departure`;
    const options = ["Additional local heritage and hidden-gem circuit", "Family-friendly slow travel and market visit", "Spiritual yatra or cultural activity", "Local nature and scenic excursion"];
    return `Day ${day}: ${options[index % options.length]}`;
  });
}

function getDestinationPricing(destination, group, pricingConfig) {
  if (!destination) {
    return {
      region: "Custom",
      baseDailyInr: pricingConfig?.regions?.["Other India"]?.[group] || TRIP_PRICING_CONFIG.regions["Other India"][group] || 5000,
      difficultyAdjustmentInr: 0,
      groupModifier: 1,
      hill: false,
      remote: false,
    };
  }

  const isNepal = destination.country === "nepal";
  const isLucknow = destination.slug === "lucknow";
  const hill = HILL_DESTINATION_SLUGS.has(destination.slug) || (/hill|mountain|lake|trek|nature|wildlife/i.test(destination.category || "") && destination.country === "nepal");
  const remote = REMOTE_DESTINATION_SLUGS.has(destination.slug);
  const region = isLucknow ? "Lucknow" : isNepal ? "Nepal" : hill ? "Hill" : "Other India";
  const baseDailyInr = pricingConfig?.regions?.[region]?.[group]
    || TRIP_PRICING_CONFIG.regions[region]?.[group]
    || TRIP_PRICING_CONFIG.regions["Other India"]?.[group]
    || 5000;

  return {
    region,
    baseDailyInr,
    difficultyAdjustmentInr: remote ? (pricingConfig?.remoteAdjustmentInr ?? TRIP_PRICING_CONFIG.remoteAdjustmentInr) : 0,
    groupModifier: 1,
    hill,
    remote,
  };
}

function roundConfiguredFee(value) {
  return Math.max(0, Math.round(Number(value) / 50) * 50);
}

export default function TripPlannerClient() {
  const [destinationQuery, setDestinationQuery] = useState("Lucknow");
  const [selectedDestination, setSelectedDestination] = useState(() => ALL_DESTINATIONS.find((item) => item.slug === "lucknow") || null);
  const [days, setDays] = useState(5);
  const [group, setGroup] = useState("Family with Kids");
  const [pricingConfig, setPricingConfig] = useState(TRIP_PRICING_CONFIG);
  const [aiSuggestion] = useState("AI assistance unavailable. The configured fallback estimate is shown without automated price changes.");
  const aiLoading = false;

  useEffect(() => {
    let cancelled = false;
    const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";
    fetch(`${API}/api/travel-pricing`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!cancelled && data?.pricing?.regions) {
          setPricingConfig({ regions: data.pricing.regions, remoteAdjustmentInr: data.pricing.remoteAdjustmentInr });
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const destinationName = selectedDestination?.name || (destinationQuery.trim() ? destinationQuery.trim() : "Custom destination");
  const pricing = useMemo(() => getDestinationPricing(selectedDestination, group, pricingConfig), [selectedDestination, group, pricingConfig]);
  const dailyFee = roundConfiguredFee((pricing.baseDailyInr + pricing.difficultyAdjustmentInr) * pricing.groupModifier);
  const companionFee = days * dailyFee;
  const outline = useMemo(() => buildDayOutline({ name: destinationName }, days), [destinationName, days]);

  const destinationSuggestions = useMemo(() => {
    const query = destinationQuery.trim().toLowerCase();
    if (!query) return ALL_DESTINATIONS.slice(0, 12);
    return ALL_DESTINATIONS
      .filter((item) => [item.name, item.stateOrProvince, item.region, item.countryName, item.category]
        .some((value) => String(value || "").toLowerCase().includes(query)))
      .slice(0, 12);
  }, [destinationQuery]);

  const chooseDestination = (item) => {
    setSelectedDestination(item);
    setDestinationQuery(item.name);
  };

  const onDestinationChange = (event) => {
    const value = event.target.value;
    setDestinationQuery(value);
    const exact = ALL_DESTINATIONS.find((item) => item.name.toLowerCase() === value.trim().toLowerCase());
    setSelectedDestination(exact || null);
  };

  const whatsappHref = `https://wa.me/919336254564?text=${encodeURIComponent([
    "Hello Himanshu, I want a custom trip quote.",
    `Destination: ${destinationName}`,
    `Traveller group: ${group}`,
    `Duration: ${days} day${days === 1 ? "" : "s"}`,
    `Daily companion fee: ₹${dailyFee.toLocaleString("en-IN")}`,
    `Estimated companion fee: ₹${companionFee.toLocaleString("en-IN")}`,
    "Pricing excludes cab/SUV, hotels, meals, entry tickets and personal expenses.",
    "Please confirm the final written route, inclusions and cost breakdown.",
  ].join("\n"))}`;

  const scrollToEnquiry = () => {
    if (typeof document === "undefined") return;
    document.getElementById("travel-home-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div id="ai-trip-planner" style={{ display: "grid", gap: 16 }}>
      <div className="trip-estimator-controls">
        <label style={{ display: "grid", gap: 6, position: "relative" }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Destination, state or circuit</span>
          <input
            type="search"
            value={destinationQuery}
            onChange={onDestinationChange}
            list="trip-destination-options"
            placeholder="Search 237 India & Nepal destinations"
            style={{ width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff" }}
          />
          <datalist id="trip-destination-options">
            {ALL_DESTINATIONS.map((item) => <option key={`${item.country}:${item.slug}`} value={item.name}>{item.countryName} · {item.stateOrProvince}</option>)}
            <option value="Custom">Custom destination</option>
          </datalist>
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Days: {days}</span>
          <input type="range" min="1" max="15" value={days} onChange={(event) => setDays(Math.max(1, Math.min(15, Number(event.target.value) || 1)))} />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Traveller group</span>
          <select value={group} onChange={(event) => setGroup(event.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff" }}>
            {GROUP_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </div>

      {destinationQuery && destinationSuggestions.length ? (
        <div className="trip-destination-suggestions" aria-label="Destination suggestions">
          {destinationSuggestions.map((item) => (
            <button key={`${item.country}:${item.slug}`} type="button" onClick={() => chooseDestination(item)}>
              <strong>{item.name}</strong>
              <small>{item.countryName} · {item.stateOrProvince}</small>
            </button>
          ))}
        </div>
      ) : null}

      <div className="trip-estimator-cost-grid">
        <div className="trip-estimator-cost-card">
          <p>Configured companion fee estimate</p>
          <div className="trip-estimator-selection"><span><strong>Destination:</strong> {destinationName}</span><span><strong>Group:</strong> {group}</span></div>
          <strong>₹{dailyFee.toLocaleString("en-IN")} per day × {days} {days === 1 ? "day" : "days"}</strong>
          <h3>₹{companionFee.toLocaleString("en-IN")}</h3>
          <small>{pricing.region} base · {pricing.hill ? "Hill adjustment" : "No hill adjustment"}{pricing.remote ? " · Remote adjustment" : ""} · Companion fee only</small>
        </div>
        <div className="trip-estimator-cost-card">
          <p>What is excluded</p>
          <ul>
            <li><strong>Cab/SUV:</strong> Custom quote required</li>
            <li><strong>Hotels:</strong> Custom quote required</li>
            <li><strong>Meals:</strong> Directly payable / actual bill</li>
            <li><strong>Entry tickets:</strong> Directly payable / actual bill</li>
            <li><strong>Personal expenses:</strong> Not included</li>
          </ul>
        </div>
      </div>

      <div className="trip-estimator-ai-note" role="status" aria-live="polite">
        <strong>{aiLoading ? "Checking AI-assisted adjustments…" : "AI assistance"}</strong>
        <p>{aiLoading ? "Using configured fallback pricing until any suggestion is available." : aiSuggestion}</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        <div style={{ border: "1px solid #d7e1ec", borderRadius: 12, padding: 14, background: "#fcfdff" }}>
          <p style={{ margin: "0 0 8px", color: "#0d366e", fontWeight: 900 }}>Day-by-day route summary</p>
          <ol style={{ margin: 0, paddingLeft: 20, color: "#1f2a44", lineHeight: 1.65, maxHeight: 280, overflowY: "auto" }}>
            {outline.map((item) => <li key={item}>{item}</li>)}
          </ol>
        </div>
        <div style={{ border: "1px solid #bfe0ca", borderRadius: 12, padding: 14, background: "#effaf4" }}>
          <p style={{ margin: "0 0 6px", color: "#14532d", fontWeight: 900 }}>What to confirm on WhatsApp</p>
          <ul style={{ margin: "8px 0 0", paddingLeft: 18, color: "#36515f", lineHeight: 1.65 }}>
            <li>Route and day-by-day inclusions</li>
            <li>Hotel and room preferences</li>
            <li>Commercial AC cab/SUV and licensed-driver availability</li>
            <li>Actual bills for hotels, transport, tickets and meals</li>
            <li>Written route, inclusions and cost breakdown before booking confirmation</li>
          </ul>
          <p style={{ margin: "10px 0 0", color: "#5c6b75", fontSize: 12, lineHeight: 1.55 }}>No invented package prices. AI suggestions never change the configured estimate automatically.</p>
        </div>
      </div>

      <div className="trip-estimator-actions">
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="trip-estimator-whatsapp">
          Request My Personalized Quote on WhatsApp
        </a>
        <button type="button" onClick={scrollToEnquiry} className="trip-estimator-quote">Get My Custom Quote</button>
        <Link href="/destinations" className="trip-estimator-explore">Explore All Destinations</Link>
      </div>
    </div>
  );
}
