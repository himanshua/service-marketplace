"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18" />
    </svg>
  );
}

export default function DestinationBrowser({ destinations }) {
  const [country, setCountry] = useState("all");
  const [region, setRegion] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 18;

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

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  function resetAndSet(setter, value) {
    setter(value);
    setPage(1);
  }

  return (
    <div>
      <div className="relative z-20 -mt-12 rounded-[28px] border border-white/80 bg-white p-3 shadow-[0_18px_50px_rgba(15,23,42,0.16)] sm:p-4 lg:-mt-16">
        <div className="grid gap-2 lg:grid-cols-[minmax(280px,1fr)_210px_230px]">
          <label
            htmlFor="destination-search"
            className="flex min-h-14 items-center gap-3 rounded-2xl bg-slate-50 px-4 ring-1 ring-slate-200 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-600"
          >
            <span className="text-slate-500">
              <SearchIcon />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">
                Where do you want to go?
              </span>
              <input
                id="destination-search"
                value={query}
                onChange={(event) =>
                  resetAndSet(setQuery, event.target.value)
                }
                placeholder="Search city, state or attraction"
                className="mt-0.5 w-full bg-transparent text-sm font-bold text-slate-950 outline-none placeholder:font-normal placeholder:text-slate-400"
              />
            </span>
          </label>

          <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-slate-50 px-4 ring-1 ring-slate-200 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-600">
            <span className="text-emerald-700">
              <GlobeIcon />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">
                Country
              </span>
              <select
                aria-label="Country"
                value={country}
                onChange={(event) => {
                  resetAndSet(setCountry, event.target.value);
                  resetAndSet(setRegion, "all");
                }}
                className="mt-0.5 w-full cursor-pointer bg-transparent text-sm font-bold text-slate-950 outline-none"
              >
                <option value="all">All countries</option>
                <option value="india">India</option>
                <option value="nepal">Nepal</option>
              </select>
            </span>
          </label>

          <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-slate-50 px-4 ring-1 ring-slate-200 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-600">
            <span className="text-emerald-700">
              <PinIcon />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">
                Region
              </span>
              <select
                aria-label="Region"
                value={region}
                onChange={(event) => resetAndSet(setRegion, event.target.value)}
                className="mt-0.5 w-full cursor-pointer bg-transparent text-sm font-bold text-slate-950 outline-none"
              >
                <option value="all">All regions</option>
                {regions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </span>
          </label>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xl font-black tracking-tight text-slate-950">
            Explore destinations
          </p>
          <p
            className="mt-1 text-sm text-slate-500"
            aria-live="polite"
          >{`${filtered.length} places found`}</p>
        </div>
        <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
          {[
            ["all", "All"],
            ["india", "India"],
            ["nepal", "Nepal"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                resetAndSet(setCountry, value);
                resetAndSet(setRegion, "all");
              }}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${
                country === value
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visible.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <Link
              key={`${item.country}-${item.slug}`}
              href={`/destinations/${item.country}/${item.slug}`}
              className="group overflow-hidden rounded-[22px] border border-slate-200/90 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.07)] transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_18px_40px_rgba(15,23,42,0.12)]"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={`${item.name}, ${item.stateOrProvince}`}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.055]"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-100 to-emerald-50 px-6 text-center">
                    <span className="rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-500">
                      Photo verification in progress
                    </span>
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-black text-slate-800 shadow-sm backdrop-blur">
                  {item.category}
                </span>
              </div>
              <div className="p-5">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-emerald-700">
                  <PinIcon /> {item.stateOrProvince}
                </p>
                <h2 className="mt-2 text-xl font-black tracking-tight text-slate-950">
                  {item.name}
                </h2>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-sm text-slate-500">
                    {item.countryName}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-lg font-bold text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white">
                    &rarr;
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-[24px] border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <p className="text-lg font-black text-slate-800">No destinations match</p>
          <p className="mt-2 text-sm text-slate-500">
            Try a different place, region or country.
          </p>
        </div>
      )}

      {pageCount > 1 && (
        <nav
          className="mt-8 flex items-center justify-center gap-2"
          aria-label="Destination pagination"
        >
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() =>
              setPage((value) => Math.max(1, value - 1))
            }
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-3 text-sm font-bold text-slate-600">
            {`Page ${safePage} of ${pageCount}`}
          </span>
          <button
            type="button"
            disabled={safePage === pageCount}
            onClick={() =>
              setPage((value) => Math.min(pageCount, value + 1))
            }
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
