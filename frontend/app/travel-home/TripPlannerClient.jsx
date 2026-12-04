"use client";

import { useMemo, useState } from "react";

const CIRCUITS = {
  Lucknow: {
    route: ["Lucknow arrival and heritage orientation", "Old Lucknow, bazaars and family-friendly food", "Residency/parks and relaxed departure"],
    baseInr: 3500,
  },
  "Varanasi-Ayodhya": {
    route: ["Lucknow arrival and transfer planning", "Ayodhya temple circuit and stay", "Varanasi ghats, temples and departure"],
    baseInr: 5200,
  },
  "Agra-Jaipur": {
    route: ["Agra arrival and Taj Mahal planning", "Agra fort and local heritage", "Jaipur transfer, forts and markets"],
    baseInr: 4800,
  },
  Uttarakhand: {
    route: ["Nainital/Dehradun arrival orientation", "Hill or pilgrimage circuit depending on season", "Rest day, local sightseeing and return"],
    baseInr: 6000,
  },
  "Nepal/Kathmandu": {
    route: ["Border or Kathmandu arrival formalities", "Kathmandu heritage, Pashupatinath and family circuit", "Bhaktapur/Patan or Pokhara extension and departure"],
    baseInr: 6500,
  },
  "Custom City": {
    route: ["Arrival city orientation", "Custom local circuit and verified attractions", "Relaxed second circuit, hidden gems and departure"],
    baseInr: 5000,
  },
};

const GROUP_MULTIPLIERS = {
  "Family with Kids": 1.15,
  "Senior Citizens": 1.1,
  "Couple": 1,
  Solo: 0.9,
  "Foreign Tourist": 1.2,
};

const WHATSAPP_NUMBER = "919336254564";

function buildDayOutline(circuit, days) {
  const base = CIRCUITS[circuit]?.route || CIRCUITS["Custom City"].route;
  if (days <= base.length) return base.slice(0, days).map((item, index) => `Day ${index + 1}: ${item}`);

  const outline = [];
  for (let day = 1; day <= days; day += 1) {
    if (day <= base.length) {
      outline.push(`Day ${day}: ${base[day - 1]}`);
    } else if (day === days) {
      outline.push(`Day ${day}: Flexible buffer, shopping or family rest, and departure`);
    } else {
      const extraIndex = (day - base.length - 1) % 4;
      const options = [
        "Additional local heritage and hidden-gem circuit",
        "Family-friendly slow travel and regional market visit",
        "Spiritual yatra or cultural activity with relaxed timing",
        "Local nature, scenic stop and optional nearby excursion",
      ];
      outline.push(`Day ${day}: ${options[extraIndex]}`);
    }
  }
  return outline;
}

export default function TripPlannerClient() {
  const [circuit, setCircuit] = useState("Lucknow");
  const [days, setDays] = useState(5);
  const [group, setGroup] = useState("Family with Kids");
  const [currency, setCurrency] = useState("INR");

  const estimate = useMemo(() => {
    const selected = CIRCUITS[circuit] || CIRCUITS["Custom City"];
    const dayFactor = Math.max(1, days);
    const totalInr = Math.round((selected.baseInr * dayFactor * (GROUP_MULTIPLIERS[group] || 1)) / 500) * 500;
    const usd = Math.round(totalInr / 83);
    const dailyInr = Math.max(2500, Math.round(totalInr / dayFactor / 100) * 100);
    const dailyUsd = Math.max(30, Math.round(dailyInr / 83));
    return { totalInr, usd, dailyInr, dailyUsd, outline: buildDayOutline(circuit, dayFactor) };
  }, [circuit, days, group]);

  const whatsAppMessage = [
    "Hello Himanshu, I want to plan a custom India/Nepal trip as a personal travel companion booking.",
    `Circuit: ${circuit}`,
    `Duration: ${days} day${days === 1 ? "" : "s"}`,
    `Group: ${group}`,
    `Preferred quote currency: ${currency}`,
    `Estimator result: ${currency === "INR" ? `₹${estimate.dailyInr.toLocaleString("en-IN")} per day; ₹${estimate.totalInr.toLocaleString("en-IN")} for ${days} days` : `$${estimate.dailyUsd} per day; $${estimate.usd} for ${days} days`}`,
    "Please share a free 10-minute intro call slot and 25% advance booking options.",
  ].join("\n");

  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsAppMessage)}`;

  return (
    <div id="ai-trip-planner" style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Destination / Circuit</span>
          <select value={circuit} onChange={(event) => setCircuit(event.target.value)} style={{ padding: "11px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff" }}>
            {Object.keys(CIRCUITS).map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Trip duration: {days} day{days === 1 ? "" : "s"}</span>
          <input type="range" min="1" max="15" value={days} onChange={(event) => setDays(Number(event.target.value))} />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 800, color: "#1f2a44" }}>Group type</span>
          <select value={group} onChange={(event) => setGroup(event.target.value)} style={{ padding: "11px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff" }}>
            {Object.keys(GROUP_MULTIPLIERS).map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>

        <fieldset style={{ border: "1px solid #b7c7d8", borderRadius: 10, margin: 0, padding: "6px 10px", background: "#fff" }}>
          <legend style={{ padding: "0 6px", color: "#1f2a44", fontWeight: 800, fontSize: 13 }}>Currency</legend>
          <div style={{ display: "flex", gap: 8 }}>
            {["INR", "USD"].map((item) => (
              <button key={item} type="button" onClick={() => setCurrency(item)} style={{ flex: 1, border: `1px solid ${currency === item ? "#0d47a1" : "#cbd5e1"}`, borderRadius: 8, padding: "7px 10px", background: currency === item ? "#eaf2ff" : "#fff", color: "#0d366e", fontWeight: 900, cursor: "pointer" }}>
                {item === "INR" ? "INR ₹" : "USD $"}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        <div style={{ border: "1px solid #d7e1ec", borderRadius: 12, padding: 14, background: "#fcfdff" }}>
          <p style={{ margin: "0 0 8px", color: "#0d366e", fontWeight: 900 }}>Sample day-by-day outline</p>
          <ol style={{ margin: 0, paddingLeft: 20, color: "#1f2a44", lineHeight: 1.65, maxHeight: 280, overflowY: "auto" }}>
            {estimate.outline.map((item) => <li key={item} style={{ marginBottom: 5 }}>{item}</li>)}
          </ol>
        </div>

        <div style={{ border: "1px solid #bfe0ca", borderRadius: 12, padding: 14, background: "#effaf4" }}>
          <p style={{ margin: "0 0 6px", color: "#14532d", fontWeight: 900 }}>Transparent companion-fee estimate</p>
          <p style={{ margin: "0 0 8px", color: "#1f2a44", lineHeight: 1.6 }}>
            <strong style={{ fontSize: 24 }}>{currency === "INR" ? `₹${estimate.dailyInr.toLocaleString("en-IN")}` : `$${estimate.dailyUsd}`} / day</strong>
          </p>
          <p style={{ margin: 0, color: "#36515f", lineHeight: 1.6 }}>
            Estimated <strong>{currency === "INR" ? `₹${estimate.totalInr.toLocaleString("en-IN")}` : `$${estimate.usd}`}</strong> for the {days}-day companion plan.
          </p>
          <p style={{ margin: "10px 0 0", color: "#5c6b75", fontSize: 12, lineHeight: 1.55 }}>
            Sample estimate only. It is not a final quote. Actual cabs/SUVs, hotels and expenses are charged transparently against provider bills; no hidden commission is added.
          </p>
        </div>
      </div>

      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" style={{ width: "fit-content", display: "inline-block", padding: "13px 18px", borderRadius: 999, background: "#16a34a", color: "#fff", fontWeight: 900, textDecoration: "none", textAlign: "center" }}>
        Book 10-Min Free Intro Call / Lock Dates (25% Advance)
      </a>
    </div>
  );
}
