"use client";

import { useMemo, useState } from "react";

const CIRCUITS = {
  Lucknow: { route: ["Lucknow arrival and heritage orientation", "Old Lucknow, bazaars and family-friendly food", "Residency/parks and relaxed departure"], baseInr: 3500 },
  "Varanasi–Ayodhya": { route: ["Lucknow or Varanasi arrival", "Ayodhya temple circuit and stay", "Varanasi ghats, temples and departure"], baseInr: 5200 },
  "Agra–Jaipur": { route: ["Agra arrival and Taj Mahal planning", "Agra Fort and local heritage", "Jaipur transfer, forts and markets"], baseInr: 4800 },
  Uttarakhand: { route: ["Nainital/Dehradun arrival orientation", "Hill or pilgrimage circuit", "Rest, hidden-gem stop and return"], baseInr: 6000 },
  "Nepal/Kathmandu": { route: ["Border or Kathmandu arrival", "Kathmandu heritage and Pashupatinath", "Bhaktapur/Patan or Pokhara extension"], baseInr: 6500 },
  Custom: { route: ["Arrival city orientation", "Custom local circuit", "Relaxed family route and departure"], baseInr: 5000 },
};

const GROUP_MULTIPLIERS = {
  "Family with Kids": 1.15,
  "Senior Citizens": 1.1,
  Couple: 1,
  Solo: 0.9,
  "International Guest": 1.2,
};

const WHATSAPP_NUMBER = "919336254564";

function buildDayOutline(circuit, days) {
  const selected = CIRCUITS[circuit] || CIRCUITS.Custom;
  const base = Array.isArray(selected.route) ? selected.route : ["Custom arrival", "Custom circuit", "Departure"];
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
  const [currency, setCurrency] = useState("INR");

  const estimate = useMemo(() => {
    try {
      const selected = CIRCUITS[circuit] || CIRCUITS.Custom;
      const safeDays = Math.max(1, Math.min(15, Number(days) || 1));
      const multiplier = GROUP_MULTIPLIERS[group] || 1;
      const totalInr = Math.round((selected.baseInr * safeDays * multiplier) / 500) * 500;
      const dailyInr = Math.max(2500, Math.round(totalInr / safeDays / 100) * 100);
      return {
        dailyInr,
        totalInr,
        dailyUsd: Math.max(30, Math.round(dailyInr / 83)),
        totalUsd: Math.round(totalInr / 83),
        outline: buildDayOutline(circuit, safeDays),
      };
    } catch (_error) {
      return { dailyInr: 3500, totalInr: 17500, dailyUsd: 42, totalUsd: 211, outline: buildDayOutline("Lucknow", 5) };
    }
  }, [circuit, days, group]);

  const whatsappHref = `https://wa.me/919336254564?text=${encodeURIComponent([
    "Hello Himanshu, I want to lock trip dates with my personal travel companion.",
    `Destination: ${circuit}`,
    `Duration: ${days} day${days === 1 ? "" : "s"}`,
    `Group: ${group}`,
    `Currency: ${currency}`,
    `Companion fee: ${currency === "INR" ? `₹${estimate.dailyInr.toLocaleString("en-IN")}/day; ₹${estimate.totalInr.toLocaleString("en-IN")} estimated total` : `$${estimate.dailyUsd}/day; $${estimate.totalUsd} estimated total`}`,
    "Please share a free 10-minute intro call slot and 25% advance booking options.",
  ].join("\n"))}`;

  return (
    <div id="ai-trip-planner" style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Destination / Circuit</span>
          <select value={circuit} onChange={(event) => setCircuit(event.target.value)} style={{ padding: "11px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff" }}>
            {Object.keys(CIRCUITS).map((item) => <option key={item} value={item}>{item === "Varanasi–Ayodhya" ? "Varanasi–Ayodhya" : item === "Agra–Jaipur" ? "Agra–Jaipur" : item === "Nepal/Kathmandu" ? "Nepal/Kathmandu" : item}</option>)}
          </select>
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Days: {days}</span>
          <input type="range" min="1" max="15" value={days} onChange={(event) => setDays(Math.max(1, Math.min(15, Number(event.target.value) || 1)))} />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Group Type</span>
          <select value={group} onChange={(event) => setGroup(event.target.value)} style={{ padding: "11px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff" }}>
            {Object.keys(GROUP_MULTIPLIERS).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>

        <fieldset style={{ border: "1px solid #b7c7d8", borderRadius: 10, margin: 0, padding: "6px 10px", background: "#fff" }}>
          <legend style={{ padding: "0 6px", color: "#1f2a44", fontWeight: 800, fontSize: 13 }}>Currency</legend>
          <div style={{ display: "flex", gap: 8 }}>
            {[
              ["INR", "INR ₹"],
              ["USD", "USD $"],
            ].map(([value, label]) => (
              <button key={value} type="button" onClick={() => setCurrency(value)} style={{ flex: 1, border: `1px solid ${currency === value ? "#0d47a1" : "#cbd5e1"}`, borderRadius: 8, padding: "7px 10px", background: currency === value ? "#eaf2ff" : "#fff", color: "#0d366e", fontWeight: 900, cursor: "pointer" }}>{label}</button>
            ))}
          </div>
        </fieldset>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        <div style={{ border: "1px solid #d7e1ec", borderRadius: 12, padding: 14, background: "#fcfdff" }}>
          <p style={{ margin: "0 0 8px", color: "#0d366e", fontWeight: 900 }}>Day-by-day route summary</p>
          <ol style={{ margin: 0, paddingLeft: 20, color: "#1f2a44", lineHeight: 1.65, maxHeight: 280, overflowY: "auto" }}>
            {(estimate.outline || []).map((item) => <li key={item}>{item}</li>)}
          </ol>
        </div>
        <div style={{ border: "1px solid #bfe0ca", borderRadius: 12, padding: 14, background: "#effaf4" }}>
          <p style={{ margin: "0 0 6px", color: "#14532d", fontWeight: 900 }}>Transparent companion fee</p>
          <p style={{ margin: "0 0 8px", color: "#1f2a44", lineHeight: 1.6 }}><strong style={{ fontSize: 24 }}>{currency === "INR" ? `₹${estimate.dailyInr.toLocaleString("en-IN")}` : `$${estimate.dailyUsd}`} / day</strong></p>
          <p style={{ margin: 0, color: "#36515f", lineHeight: 1.6 }}>Estimated <strong>{currency === "INR" ? `₹${estimate.totalInr.toLocaleString("en-IN")}` : `$${estimate.totalUsd}`}</strong> for {days} day{days === 1 ? "" : "s"}.</p>
          <ul style={{ margin: "10px 0 0", paddingLeft: 18, color: "#36515f", fontSize: 12, lineHeight: 1.65 }}>
            <li><strong>Included in Companion Fee:</strong> route planning, local hosting, on-ground guidance, hotel &amp; cab coordination.</li>
            <li><strong>Paid Separately at Actual Bills:</strong> hotels, commercial AC cab/driver, monument entry tickets, meals, and the host's actual outstation train/bus transit and simple stay when starting outside Lucknow.</li>
          </ul>
          <p style={{ margin: "8px 0 0", color: "#5c6b75", fontSize: 12, lineHeight: 1.55 }}>Sample estimate only. Actual transport and stay arrangements are shared upfront with no hidden markup.</p>
        </div>
      </div>

      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" style={{ width: "fit-content", maxWidth: "100%", display: "inline-block", padding: "13px 18px", borderRadius: 999, background: "#16a34a", color: "#fff", fontWeight: 900, textDecoration: "none", textAlign: "center", boxSizing: "border-box" }}>
        Lock These Dates on WhatsApp
      </a>
    </div>
  );
}
