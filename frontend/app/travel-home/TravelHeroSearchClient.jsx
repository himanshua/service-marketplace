"use client";

import { useMemo, useState } from "react";
import { ALL_DESTINATIONS } from "../destinations/destinationData";

export default function TravelHeroSearchClient() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [date, setDate] = useState("");
  const [open, setOpen] = useState(false);

  const suggestions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return ALL_DESTINATIONS
      .filter((item) => [item.name, item.stateOrProvince, item.countryName, item.category].join(" ").toLowerCase().includes(needle))
      .slice(0, 8);
  }, [query]);

  const message = [
    "Hello Himanshu, I want to plan a private India/Nepal trip.",
    `Destination: ${selected?.name || query.trim() || "Flexible / to be discussed"}`,
    `Preferred date: ${date || "Flexible / to be discussed"}`,
  ].join("\n");
  const whatsappHref = `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;

  return (
    <div className="travel-hero-search-shell">
      <div className="travel-hero-search-field">
        <label htmlFor="travel-hero-destination">Where do you want to go?</label>
        <input
          id="travel-hero-destination"
          value={query}
          placeholder="Search city, destination or attraction..."
          onChange={(event) => { setQuery(event.target.value); setSelected(null); setOpen(true); }}
          onFocus={() => setOpen(true)}
          autoComplete="off"
        />
        {open && query && suggestions.length > 0 && (
          <div className="travel-hero-suggestions" role="listbox">
            {suggestions.map((item) => (
              <button
                key={`${item.country}-${item.slug}`}
                type="button"
                role="option"
                onClick={() => { setSelected(item); setQuery(item.name); setOpen(false); }}
              >
                <img src={item.image || `/images/wiki/destinations/${item.slug}.jpg`} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                <span><strong>{item.name}</strong><small>{item.stateOrProvince} · {item.countryName}</small></span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="travel-hero-search-field travel-hero-date-field">
        <label htmlFor="travel-hero-date">When do you plan to travel?</label>
        <input
          id="travel-hero-date"
          type="date"
          min={new Date().toISOString().slice(0, 10)}
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </div>

      <a className="travel-hero-primary-cta" href={whatsappHref} target="_blank" rel="noopener noreferrer">
        Start by Messaging Your Guide
      </a>

      <div className="travel-hero-trust-row">
        <span>All Tours Customizable</span>
        <span>100% Private Tours</span>
        <span>Quality Assured Guides</span>
      </div>
    </div>
  );
}
