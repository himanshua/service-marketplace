"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ALL_DESTINATIONS } from "../destinations/destinationData";

const COMPANION_FEE_PER_DAY_INR = 4000;
const GROUP_TYPES = ["Family with Kids", "Senior Citizens", "Couple", "Solo", "International Guest"];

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

export default function TripPlannerClient() {
  const [destinationQuery, setDestinationQuery] = useState("Lucknow");
  const [selectedDestination, setSelectedDestination] = useState(() => ALL_DESTINATIONS.find((item) => item.slug === "lucknow") || null);
  const [days, setDays] = useState(5);
  const [group, setGroup] = useState("Family with Kids");

  const companionFee = days * COMPANION_FEE_PER_DAY_INR;
  const destinationName = selectedDestination?.name || (destinationQuery.trim() ? destinationQuery.trim() : "Custom destination");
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
    `Duration: ${days} day${days === 1 ? "" : "s"}`,
    `Group: ${group}`,
    `Indicative companion fee: ₹${companionFee.toLocaleString("en-IN")}`,
    "Please share a personalized route, itinerary, separate cab/hotel costs and a clear final cost breakdown.",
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
          {destinationQuery && !selectedDestination && destinationQuery.toLowerCase() !== "custom" ? (
            <small style={{ color: "#64748b", fontSize: 11 }}>Select a suggestion or continue with this custom destination.</small>
          ) : null}
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Days: {days}</span>
          <input type="range" min="1" max="15" value={days} onChange={(event) => setDays(Math.max(1, Math.min(15, Number(event.target.value) || 1)))} />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Group Type</span>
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
          <p>Indicative companion fee</p>
          <strong>₹{COMPANION_FEE_PER_DAY_INR.toLocaleString("en-IN")} × {days} {days === 1 ? "day" : "days"}</strong>
          <h3>₹{companionFee.toLocaleString("en-IN")}</h3>
          <small>Companion fee only · Indicative, subject to written confirmation</small>
        </div>
        <div className="trip-estimator-cost-card">
          <p>Other trip costs</p>
          <ul>
            <li><strong>Cab/SUV:</strong> Custom quote required</li>
            <li><strong>Hotels:</strong> Custom quote required</li>
            <li><strong>Meals:</strong> Directly payable / actual bill</li>
            <li><strong>Entry tickets:</strong> Directly payable / actual bill</li>
            <li><strong>Personal expenses:</strong> Not included</li>
          </ul>
        </div>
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
          <p style={{ margin: "10px 0 0", color: "#5c6b75", fontSize: 12, lineHeight: 1.55 }}>No invented package prices. Final costs and inclusions are confirmed in writing before booking.</p>
        </div>
      </div>

      <div className="trip-estimator-actions">
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="trip-estimator-whatsapp">
          Request My Personalized Quote on WhatsApp
        </a>
        <button type="button" onClick={scrollToEnquiry} className="trip-estimator-quote">
          Get My Custom Quote
        </button>
        <Link href="/destinations" className="trip-estimator-explore">
          Explore All Destinations
        </Link>
      </div>
    </div>
  );
}
