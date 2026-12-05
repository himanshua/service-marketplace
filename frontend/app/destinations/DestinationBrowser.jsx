"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export default function DestinationBrowser({ destinations }) {
  const [country, setCountry] = useState("all");
  const [region, setRegion] = useState("all");
  const [query, setQuery] = useState("");

  const regions = useMemo(() => {
    const items = destinations
      .filter((item) => country === "all" || item.country === country)
      .map((item) => item.region);
    return [...new Set(items)].sort();
  }, [country, destinations]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return destinations.filter((item) => {
      if (country !== "all" && item.country !== country) return false;
      if (region !== "all" && item.region !== region) return false;
      if (!needle) return true;
      return [item.name, item.stateOrProvince, item.region, item.category]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [country, destinations, query, region]);

  return (
    <div>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_220px]">
        <label className="sr-only" htmlFor="destination-search">Search destinations</label>
        <input
          id="destination-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search a destination or region"
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-emerald-600"
        />
        <select
          aria-label="Country"
          value={country}
          onChange={(event) => {
            setCountry(event.target.value);
            setRegion("all");
          }}
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
        >
          <option value="all">All countries</option>
          <option value="india">India</option>
          <option value="nepal">Nepal</option>
        </select>
        <select
          aria-label="Region"
          value={region}
          onChange={(event) => setRegion(event.target.value)}
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
        >
          <option value="all">All regions</option>
          {regions.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>

      <p className="mt-5 text-sm text-slate-600" aria-live="polite">
        Showing {filtered.length} destinations
      </p>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <Link
            key={`${item.country}-${item.slug}`}
            href={`/destinations/${item.country}/${item.slug}`}
            className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="aspect-[16/10] bg-slate-100">
              {item.image ? (
                <img
                  src={item.image}
                  alt={`${item.name}, ${item.stateOrProvince}`}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full items-center justify-center px-6 text-center text-sm font-semibold text-slate-500">
                  Destination photo being verified
                </div>
              )}
            </div>
            <div className="p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                {item.stateOrProvince} · {item.countryName}
              </p>
              <h2 className="mt-2 text-xl font-black text-slate-950">{item.name}</h2>
              <p className="mt-2 text-sm text-slate-600">{item.category}</p>
              <span className="mt-4 inline-block text-sm font-bold text-emerald-700">Explore destination →</span>
            </div>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
          No destination matches that search. Try another place or region.
        </div>
      )}
    </div>
  );
}
