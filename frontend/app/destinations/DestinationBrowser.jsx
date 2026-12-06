"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import styles from "./DestinationBrowser.clean.module.css";

export default function DestinationBrowser({ destinations }) {
  const [country, setCountry] = useState("all");
  const [region, setRegion] = useState("all");
  const [administration, setAdministration] = useState("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 18;

  const regions = useMemo(() => {
    const items = destinations
      .filter((item) => country === "all" || item.country === country)
      .map((item) => item.region);
    return [...new Set(items)].sort();
  }, [country, destinations]);

  const administrations = useMemo(() => {
    const items = destinations
      .filter((item) => country === "all" || item.country === country)
      .filter((item) => region === "all" || item.region === region)
      .map((item) => item.stateOrProvince);
    return [...new Set(items)].sort();
  }, [country, destinations, region]);

  const categories = useMemo(
    () =>
      [...new Set(destinations.map((item) => item.category).filter(Boolean))].sort(),
    [destinations]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return destinations.filter((item) => {
      if (country !== "all" && item.country !== country) return false;
      if (region !== "all" && item.region !== region) return false;
      if (administration !== "all" && item.stateOrProvince !== administration)
        return false;
      if (category !== "all" && item.category !== category) return false;
      if (!needle) return true;
      return [item.name, item.stateOrProvince, item.region, item.category]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [country, destinations, query, region, administration, category]);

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
    <div className={styles.shell}>
      <div className={styles.searchPanel}>
        <label className={`${styles.field} ${styles.searchField}`} htmlFor="destination-search">
          <span className={styles.fieldLabel}>Where do you want to go?</span>
          <input
            id="destination-search"
            value={query}
            onChange={(event) => resetAndSet(setQuery, event.target.value)}
            placeholder="Search city, state or attraction"
            className={styles.control}
          />
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Country</span>
          <select
            aria-label="Country"
            value={country}
            onChange={(event) => {
              resetAndSet(setCountry, event.target.value);
              resetAndSet(setRegion, "all");
              resetAndSet(setAdministration, "all");
            }}
            className={styles.control}
          >
            <option value="all">All countries</option>
            <option value="india">India</option>
            <option value="nepal">Nepal</option>
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Region</span>
          <select
            aria-label="Region"
            value={region}
            onChange={(event) => {
              resetAndSet(setRegion, event.target.value);
              resetAndSet(setAdministration, "all");
            }}
            className={styles.control}
          >
            <option value="all">All regions</option>
            {regions.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>State/Province</span>
          <select
            aria-label="State/Province"
            value={administration}
            onChange={(event) => resetAndSet(setAdministration, event.target.value)}
            className={styles.control}
          >
            <option value="all">All states/provinces</option>
            {administrations.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Category</span>
          <select
            aria-label="Category"
            value={category}
            onChange={(event) => resetAndSet(setCategory, event.target.value)}
            className={styles.control}
          >
            <option value="all">All categories</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </div>

      <div className={styles.toolbar}>
        <p className={styles.resultText} aria-live="polite">{filtered.length} destinations found</p>
        {(country !== "all" || region !== "all" || administration !== "all" || category !== "all" || query) && (
          <button
            type="button"
            className={`at-cta-btn at-cta-primary ${styles.clear}`}
            onClick={() => {
              setCountry("all");
              setRegion("all");
              setAdministration("all");
              setCategory("all");
              setQuery("");
              setPage(1);
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {visible.length > 0 ? (
        <div className={styles.grid}>
          {visible.map((item) => (
            <Link
              key={`${item.country}-${item.slug}`}
              href={`/destinations/${item.country}/${item.slug}`}
              className={styles.card}
            >
              <div className={styles.imageWrap}>
                {item.image || item.slug ? (
                  <img
                    src={item.image || `/images/wiki/destinations/${item.slug}.jpg`}
                    alt={`${item.name}, ${item.stateOrProvince}, ${item.countryName}`}
                    className={styles.image}
                    loading="lazy"
                    decoding="async"
                    onError={(event) => {
                      event.currentTarget.hidden = true;
                      event.currentTarget.parentElement?.querySelector("[data-fallback]")?.removeAttribute("hidden");
                    }}
                  />
                ) : null}
                <div className={styles.fallback} data-fallback hidden={Boolean(item.image)}>
                  <span className={styles.fallbackMark}>{item.name}</span>
                </div>
                <span className={styles.category}>{item.category}</span>
              </div>
              <div className={styles.body}>
                <p className={styles.location}>{item.stateOrProvince}</p>
                <h2 className={styles.title}>{item.name}</h2>
                <p className={styles.description}>{item.overview}</p>
                <div className={styles.footer}>
                  <span className={styles.country}>{item.countryName}</span>
                  <span className={styles.details}>View Details</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className={styles.empty}>
          <p className="text-lg font-black text-slate-800">No destinations match</p>
          <p className="mt-2 text-sm text-slate-500">
            Try a different place, region or country.
          </p>
        </div>
      )}

      {pageCount > 1 && (
        <nav className={styles.pagination} aria-label="Destination pagination">
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className={`at-cta-btn ${styles.pageButton}`}
          >
            Previous
          </button>
          <span className={styles.pageText}>{`Page ${safePage} of ${pageCount}`}</span>
          <button
            type="button"
            disabled={safePage === pageCount}
            onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
            className={`at-cta-btn ${styles.pageButton}`}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
