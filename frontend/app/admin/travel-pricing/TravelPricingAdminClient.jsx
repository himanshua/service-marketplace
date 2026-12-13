"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";
const REGIONS = ["Lucknow", "Other India", "Nepal", "Hill"];
const GROUPS = ["Solo", "Couple", "Family with Kids", "Senior Citizens", "Friends/Group", "International Guest"];

const INITIAL_PRICING = {
  Lucknow: { Solo: 4000, Couple: 4600, "Family with Kids": 5000, "Senior Citizens": 4600, "Friends/Group": 5400, "International Guest": 5000 },
  "Other India": { Solo: 5000, Couple: 5750, "Family with Kids": 6250, "Senior Citizens": 5750, "Friends/Group": 6750, "International Guest": 6250 },
  Nepal: { Solo: 6000, Couple: 6900, "Family with Kids": 7500, "Senior Citizens": 6900, "Friends/Group": 8100, "International Guest": 7500 },
  Hill: { Solo: 6000, Couple: 6900, "Family with Kids": 7500, "Senior Citizens": 6900, "Friends/Group": 8100, "International Guest": 7500 },
};

export default function TravelPricingAdminClient() {
  const [regions, setRegions] = useState(INITIAL_PRICING);
  const [remoteAdjustment, setRemoteAdjustment] = useState(1500);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("token") || "";
        const me = await fetch(`${API}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        const meData = await me.json().catch(() => ({}));
        if (!me.ok || meData?.user?.role !== "useradmin") {
          if (!cancelled) setError("Admin access required.");
          return;
        }

        const response = await fetch(`${API}/api/travel-pricing/admin`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data?.message || "Unable to load pricing.");
        if (!cancelled && data?.pricing?.regions) {
          setRegions(data.pricing.regions);
          setRemoteAdjustment(Number(data.pricing.remoteAdjustmentInr ?? 1500));
        }
      } catch (err) {
        if (!cancelled) setError(err?.message || "Unable to load pricing.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const updateRate = (region, group, value) => {
    setRegions((current) => ({
      ...current,
      [region]: { ...current[region], [group]: value },
    }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const token = localStorage.getItem("token") || "";
      const normalized = {};
      for (const region of REGIONS) {
        normalized[region] = {};
        for (const group of GROUPS) normalized[region][group] = Number(regions[region][group]);
      }

      const response = await fetch(`${API}/api/travel-pricing/admin`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ regions: normalized, remoteAdjustmentInr: Number(remoteAdjustment) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Unable to save pricing.");
      setRegions(data.pricing.regions);
      setRemoteAdjustment(Number(data.pricing.remoteAdjustmentInr ?? 1500));
      setNotice("Pricing saved. The public estimator will use the latest rates.");
    } catch (err) {
      setError(err?.message || "Unable to save pricing.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <main style={{ padding: 24 }}><h1>Dynamic Traveller Pricing</h1><p>Loading…</p></main>;
  if (error && !regions) return <main style={{ padding: 24 }}><h1>Dynamic Traveller Pricing</h1><p style={{ color: "#b91c1c" }}>{error}</p></main>;

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px" }}>
      <nav style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <Link href="/admin">Admin Dashboard</Link>
        <Link href="/travel-home#ai-trip-planner">View Trip Estimator</Link>
      </nav>
      <h1>Dynamic Traveller Pricing</h1>
      <p style={{ color: "#4a6071", lineHeight: 1.6 }}>Edit daily companion fees in INR. Changes apply to the public estimator after saving.</p>

      {error ? <div role="alert" style={{ padding: 12, borderRadius: 10, background: "#fff1f2", color: "#991b1b", marginBottom: 12 }}>{error}</div> : null}
      {notice ? <div role="status" style={{ padding: 12, borderRadius: 10, background: "#ecfdf5", color: "#166534", marginBottom: 12 }}>{notice}</div> : null}

      <form onSubmit={save}>
        <div style={{ overflowX: "auto", border: "1px solid #d7e1ec", borderRadius: 12 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: 12, background: "#f8fafc" }}>Region</th>
                {GROUPS.map((group) => <th key={group} style={{ padding: 12, background: "#f8fafc" }}>{group}</th>)}
              </tr>
            </thead>
            <tbody>
              {REGIONS.map((region) => (
                <tr key={region}>
                  <th style={{ textAlign: "left", padding: 12 }}>{region}</th>
                  {GROUPS.map((group) => (
                    <td key={group} style={{ padding: 8 }}>
                      <label style={{ display: "grid", gap: 4 }}>
                        <span style={{ fontSize: 12, color: "#64748b" }}>₹ / day</span>
                        <input
                          type="number"
                          min="0"
                          step="50"
                          required
                          value={regions[region]?.[group] ?? 0}
                          onChange={(event) => updateRate(region, group, event.target.value)}
                          style={{ width: 120, maxWidth: "100%", boxSizing: "border-box", padding: "8px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                        />
                      </label>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <label style={{ display: "grid", gap: 6, maxWidth: 280, marginTop: 16 }}>
          <strong>Remote destination adjustment (₹ / day)</strong>
          <input
            type="number"
            min="0"
            step="50"
            required
            value={remoteAdjustment}
            onChange={(event) => setRemoteAdjustment(event.target.value)}
            style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
          />
        </label>

        <button type="submit" disabled={saving} style={{ marginTop: 16, padding: "11px 18px", borderRadius: 999, border: 0, background: "#0d47a1", color: "#fff", fontWeight: 900, cursor: saving ? "wait" : "pointer" }}>
          {saving ? "Saving…" : "Save Traveller Pricing"}
        </button>
      </form>
    </main>
  );
}
