"use client";

import { useMemo, useState } from "react";

const CIRCUITS = {
  Lucknow: ["Lucknow arrival and heritage orientation", "Old Lucknow, bazaars and family-friendly food", "Residency/parks and relaxed departure"],
  "Varanasi–Ayodhya": ["Lucknow or Varanasi arrival", "Ayodhya temple circuit and stay", "Varanasi ghats, temples and departure"],
  "Agra–Jaipur": ["Agra arrival and Taj Mahal planning", "Agra Fort and local heritage", "Jaipur transfer, forts and markets"],
  Uttarakhand: ["Nainital/Dehradun arrival orientation", "Hill or pilgrimage circuit", "Rest, hidden-gem stop and return"],
  "Nepal/Kathmandu": ["Border or Kathmandu arrival", "Kathmandu heritage and Pashupatinath", "Bhaktapur/Patan or Pokhara extension"],
  Custom: ["Arrival city orientation", "Custom local circuit", "Relaxed family route and departure"],
};

const GROUP_TYPES = ["Family with Kids", "Senior Citizens", "Couple", "Solo", "International Guest"];

function buildDayOutline(circuit, days) {
  const base = CIRCUITS[circuit] || CIRCUITS.Custom;
  const safeDays = Math.max(1, Math.min(15, Number(days) || 1));

  return Array.from({ length: safeDays }, (_, index) => {
    const day = index + 1;
    if (index < base.length) return `Day ${day}: ${base[index]}`;
    if (day === safeDays) return `Day ${day}: Flexible buffer, shopping or family rest, and departure`;
    const options = ["Additional local heritage and hidden-gem circuit", "Family-friendly slow travel and market visit", "Spiritual yatra or cultural activity", "Local nature and scenic excursion"];
    return `Day ${day}: ${options[index % options.length]}`;
  });
}

export default function TripPlannerClient() {
  const [circuit, setCircuit] = useState("Lucknow");
  const [days, setDays] = useState(5);
  const [group, setGroup] = useState("Family with Kids");

  const outline = useMemo(() => buildDayOutline(circuit, days), [circuit, days]);

  const whatsappHref = `https://wa.me/919336254564?text=${encodeURIComponent([
    "Hello Himanshu, I want to plan and confirm a trip.",
    `Destination: ${circuit}`,
    `Duration: ${days} day${days === 1 ? "" : "s"}`,
    `Group: ${group}`,
    "Please share a personalized route, inclusions, actual transport/hotel costs and a free 10-minute intro call slot.",
  ].join("\n"))}`;

  return (
    <div id="ai-trip-planner" style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Destination / Circuit</span>
          <select value={circuit} onChange={(event) => setCircuit(event.target.value)} style={{ padding: "11px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff" }}>
            {Object.keys(CIRCUITS).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Days: {days}</span>
          <input type="range" min="1" max="15" value={days} onChange={(event) => setDays(Math.max(1, Math.min(15, Number(event.target.value) || 1)))} />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Group Type</span>
          <select value={group} onChange={(event) => setGroup(event.target.value)} style={{ padding: "11px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff" }}>
            {GROUP_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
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
          <p style={{ margin: "10px 0 0", color: "#5c6b75", fontSize: 12, lineHeight: 1.55 }}>No invented package prices or fixed advance claims. Final costs and inclusions are confirmed in writing before booking.</p>
        </div>
      </div>

      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" style={{ width: "fit-content", maxWidth: "100%", display: "inline-block", padding: "13px 18px", borderRadius: 999, background: "#16a34a", color: "#fff", fontWeight: 900, textDecoration: "none", textAlign: "center", boxSizing: "border-box" }}>
        Request Your Personalized Route and Cost Breakdown on WhatsApp
      </a>
    </div>
  );
}
