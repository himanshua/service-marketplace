"use client";

import { useState } from "react";
import { FEATURED_DESTINATIONS } from "../destinations/destinationData";

const services = [
  "Local itinerary & guide",
  "Personal travel companion",
  "Street walking & food walk",
  "Temple, mosque & spiritual circuit",
  "Air ticket assistance",
  "Train ticket assistance",
  "Bus ticket assistance",
  "Family-safe hotel booking",
  "Homestay / guesthouse booking",
  "Car with licensed driver",
  "Need only a driver",
  "Personal route companion",
  "Airport/railway/bus pickup",
  "One-day local sightseeing",
  "Multi-day overland road trip",
  "Senior-citizen friendly itinerary",
  "Family with kids itinerary",
  "Solo / couple travel planning",
  "Foreign tourist trip support",
  "India to Nepal border route",
  "Hidden gems & local experiences",
  "Shopping and market planning",
  "Restaurant and local food planning",
  "Complete India/Nepal package",
];

export default function PrivateToursSection() {
  const [selectedServices, setSelectedServices] = useState(["Local itinerary & guide"]);
  const message = [
    "Hello Himanshu, I want to customize a private India/Nepal tour.",
    `Requested services: ${selectedServices.join(", ") || "Complete trip planning"}`,
    "Please personalize the itinerary and contact me on WhatsApp.",
  ].join("\n");
  const whatsappHref = `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;

  return (
    <section id="private-tours" style={{ marginBottom: 18, border: "1px solid #d7e1ec", borderRadius: 14, background: "#fff", boxShadow: "0 12px 30px rgba(15,45,74,.08)", overflow: "hidden", padding: 20 }}>
      <p style={{ margin: "0 0 5px", color: "#0d47a1", fontWeight: 900, fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase" }}>Choose Your Travel Support</p>
      <h3 style={{ margin: "0 0 12px", color: "#17324f", fontSize: "clamp(20px,3vw,28px)" }}>Select the services you need</h3>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
        {services.map((service) => (
          <label key={service} style={{ display: "flex", alignItems: "center", gap: 9, minHeight: 44, padding: "9px 11px", border: "1px solid #dde6f1", borderRadius: 10, background: selectedServices.includes(service) ? "#eaf2ff" : "#fff", color: "#1f2a44", fontWeight: 800, cursor: "pointer" }}>
            <input type="checkbox" checked={selectedServices.includes(service)} onChange={() => setSelectedServices((current) => current.includes(service) ? current.filter((item) => item !== service) : [...current, service])} style={{ width: 17, height: 17, accentColor: "#0d47a1" }} />
            <span>{service}</span>
          </label>
        ))}
      </div>

      <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 10, border: "1px solid #d5e4d8", background: "#f3faf5", color: "#36513d", lineHeight: 1.65, fontSize: 13 }}>
        <strong>Transparent transport support:</strong> Commercial AC cab/SUV with a licensed driver can be arranged through verified providers on actual bills, with no hidden commission.
      </div>

      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 46, marginTop: 14, padding: "11px 16px", borderRadius: 999, background: "#16a34a", color: "#fff", fontWeight: 900, textDecoration: "none" }}>
        Send Selected Services on WhatsApp
      </a>

      {FEATURED_DESTINATIONS.length > 0 && (
        <div style={{ marginTop: 24, borderTop: "1px solid #e8eef6", paddingTop: 18 }}>
          <h3 style={{ margin: "0 0 12px", color: "#17324f", fontSize: 20 }}>Popular India and Nepal Tour Destinations</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
            {FEATURED_DESTINATIONS.map((item) => (
              <a key={`${item.country}-${item.slug}`} href={`/destinations/${item.country}/${item.slug}?src=travel_home_featured`} style={{ position: "relative", display: "block", minHeight: 150, borderRadius: 12, overflow: "hidden", textDecoration: "none", border: "1px solid #dbe4ef", background: "#eaf0f7" }}>
                <img src={item.image || `/images/wiki/destinations/${item.slug}.jpg`} alt={`${item.name}, ${item.stateOrProvince}, ${item.countryName}`} loading="lazy" style={{ width: "100%", height: 150, objectFit: "cover", display: "block" }} />
                <span style={{ position: "absolute", left: 8, right: 8, bottom: 8, borderRadius: 8, background: "rgba(15,23,42,.82)", color: "#fff", padding: "8px 9px", fontWeight: 900, fontSize: 13, textAlign: "center", lineHeight: 1.25 }}>
                  {item.name}<div style={{ fontSize: 10, opacity: .85, marginTop: 2 }}>{item.stateOrProvince} · {item.countryName}</div>
                </span>
              </a>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
            <a href="/destinations?src=travel_home_popular" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 46, padding: "11px 18px", borderRadius: 999, border: "1px solid #0d47a1", background: "#0d47a1", color: "#fff", fontWeight: 900, textDecoration: "none", boxShadow: "0 8px 18px rgba(13,71,161,.18)" }}>
              Explore All Destinations
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
