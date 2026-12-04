"use client";

import { useState } from "react";

const DESTINATIONS = [
  { name: "Lucknow", image: "/images/travel11.jpeg", href: "/travel-guide?src=popular_lucknow#travel-guide-form" },
  { name: "Ayodhya", image: "/images/wiki/ayodhya_ram_mandir_inauguration_day_picture.jpg", href: "/travel-guide?src=popular_ayodhya#travel-guide-form" },
  { name: "Varanasi", image: "/images/Travel10.jpg", href: "/travel-guide?src=popular_varanasi#travel-guide-form" },
  { name: "Agra & Taj Mahal", image: "/images/Travel10.jpg", href: "/taj-mahal-agra-from-lucknow?src=popular_agra" },
  { name: "Jaipur", image: "/images/travel13.jpeg", href: "/travel-guide?src=popular_jaipur#travel-guide-form" },
  { name: "Uttarakhand", image: "/images/KedarnathTerra.jpg", href: "/travel-guide?src=popular_uttarakhand#travel-guide-form" },
  { name: "Kathmandu & Nepal", image: "/images/travel15.jpeg", href: "/travel-guide?src=popular_nepal#travel-guide-form" },
  { name: "Custom India Tour", image: "/images/travel14.jpeg", href: "/travel-guide?src=popular_custom#travel-guide-form" },
];

export default function PrivateToursSection() {
  const [destination, setDestination] = useState("Lucknow");
  const [date, setDate] = useState("");

  const message = [
    "Hello Himanshu, I want to customize a private India/Nepal tour.",
    `Destination: ${destination}`,
    `Preferred date: ${date || "Flexible / to be discussed"}`,
    "Please personalize the itinerary and contact me on WhatsApp.",
  ].join("\n");

  const whatsappHref = `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;

  return (
    <section
      id="private-tours"
      style={{
        marginBottom: 18,
        border: "1px solid #d7e1ec",
        borderRadius: 14,
        background: "#fff",
        boxShadow: "0 12px 30px rgba(15, 45, 74, 0.08)",
        overflow: "hidden",
      }}
    >
      <div style={{ padding: "22px 24px 16px", textAlign: "center", background: "linear-gradient(135deg, #f5f9ff 0%, #fff 70%)" }}>
        <p style={{ margin: "0 0 6px", color: "#0d47a1", fontWeight: 900, letterSpacing: "0.06em", fontSize: 12, textTransform: "uppercase" }}>
          Customizable Private Tours
        </p>
        <h2 style={{ margin: "0 auto", maxWidth: 760, color: "#17324f", fontSize: "clamp(24px, 4vw, 38px)", lineHeight: 1.15 }}>
          Simply Message Your Local Tour Guide to Personalize Your Tour
        </h2>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10, padding: "14px 24px 12px", alignItems: "end" }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ color: "#1f2a44", fontWeight: 800, fontSize: 13 }}>Destination</span>
          <select value={destination} onChange={(event) => setDestination(event.target.value)} style={{ width: "100%", padding: "11px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff", color: "#1f2a44" }}>
            {DESTINATIONS.map((item) => <option key={item.name}>{item.name}</option>)}
          </select>
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ color: "#1f2a44", fontWeight: 800, fontSize: 13 }}>Date</span>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1px solid #b7c7d8", background: "#fff", color: "#1f2a44" }} />
        </label>

        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", minHeight: 43, alignItems: "center", justifyContent: "center", borderRadius: 10, background: "#16a34a", color: "#fff", fontWeight: 900, textDecoration: "none", textAlign: "center", padding: "10px 14px" }}>
          Start by Messaging Your Guide
        </a>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", borderTop: "1px solid #e8eef6" }}>
        {[
          ["All Tours Customizable", "Start by messaging your guide"],
          ["100% Private Tours", "Just you and your local guide"],
          ["Quality Assured Guides", "Screened and verified via interviews"],
        ].map(([title, copy]) => (
          <div key={title} style={{ padding: "16px 20px", borderRight: "1px solid #e8eef6", textAlign: "center" }}>
            <div style={{ color: "#0d366e", fontWeight: 900, fontSize: 14 }}>{title}</div>
            <div style={{ color: "#64748b", fontSize: 12, lineHeight: 1.5, marginTop: 4 }}>{copy}</div>
          </div>
        ))}
      </div>

      <div style={{ padding: "18px 24px 24px", borderTop: "1px solid #e8eef6", background: "#fbfdff" }}>
        <h3 style={{ margin: "0 0 12px", color: "#17324f", fontSize: 20 }}>Popular India and Nepal Tour Destinations</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
          {DESTINATIONS.map((item) => (
            <a key={item.name} href={item.href} style={{ position: "relative", display: "block", minHeight: 150, borderRadius: 12, overflow: "hidden", textDecoration: "none", border: "1px solid #dbe4ef", background: "#eaf0f7" }}>
              <img src={item.image} alt={`${item.name} private guide tour destination`} loading="lazy" style={{ width: "100%", height: 150, objectFit: "cover", display: "block" }} />
              <span style={{ position: "absolute", left: 8, right: 8, bottom: 8, borderRadius: 8, background: "rgba(15, 23, 42, 0.82)", color: "#fff", padding: "8px 9px", fontWeight: 900, fontSize: 13, textAlign: "center", lineHeight: 1.25 }}>
                {item.name}
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
