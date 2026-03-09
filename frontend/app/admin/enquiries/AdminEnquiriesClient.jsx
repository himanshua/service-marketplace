"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

function formatDateTime(value) {
  if (!value) return "";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleString();
}

export default function AdminEnquiriesClient() {
  const [enquiries, setEnquiries] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [limit, setLimit] = useState(50);
  const [skip, setSkip] = useState(0);

  const page = useMemo(() => Math.floor(skip / limit) + 1, [skip, limit]);

  const fetchEnquiries = () => {
    const token = localStorage.getItem("token");
    setLoading(true);
    setError("");

    fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/enquiries/admin?limit=${encodeURIComponent(
        limit
      )}&skip=${encodeURIComponent(skip)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    )
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) throw new Error(data?.message || "Failed to fetch enquiries.");
        setEnquiries(data.enquiries || []);
        setTotal(data.total || 0);
      })
      .catch((err) => {
        setError(err?.message || "Failed to fetch enquiries.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchEnquiries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit, skip]);

  const canPrev = skip > 0;
  const canNext = skip + limit < total;

  return (
    <main>
      <nav style={{ marginBottom: 24 }}>
        <Link href="/admin/" style={{ marginRight: 16 }}>
          Admin Dashboard
        </Link>
        <Link href="/admin/services">Admin Services</Link>
      </nav>

      <h1>Enquiries</h1>

      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
        <div>
          <strong>Total:</strong> {total}
        </div>
        <label>
          <span style={{ marginRight: 8 }}>Per page</span>
          <select
            value={limit}
            onChange={(e) => {
              setSkip(0);
              setLimit(parseInt(e.target.value, 10));
            }}
          >
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
            <option value={200}>200</option>
          </select>
        </label>
        <button onClick={fetchEnquiries} disabled={loading}>
          Refresh
        </button>
      </div>

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 16 }}>
        <button
          onClick={() => setSkip((s) => Math.max(s - limit, 0))}
          disabled={!canPrev || loading}
        >
          Prev
        </button>
        <div>
          Page {page}
        </div>
        <button
          onClick={() => setSkip((s) => s + limit)}
          disabled={!canNext || loading}
        >
          Next
        </button>
      </div>

      {loading && <div>Loading...</div>}
      {error && <div style={{ color: "crimson" }}>Error: {error}</div>}

      {!loading && !error && (
        <table>
          <thead>
            <tr>
              <th>Created</th>
              <th>Type</th>
              <th>Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Office</th>
              <th>Website</th>
              <th>Budget</th>
              <th>Timeline</th>
              <th>Trip</th>
              <th>Vehicle</th>
              <th>Pickup</th>
              <th>Drop</th>
              <th>Date</th>
              <th>Time</th>
              <th>Pax</th>
              <th>Message</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {enquiries.map((enq) => (
              <tr key={enq._id}>
                <td>{formatDateTime(enq.createdAt)}</td>
                <td>{enq.enquiryType || "car"}</td>
                <td>{enq.name}</td>
                <td>
                  {enq.phone ? (
                    <a
                      href={`https://wa.me/${String(enq.phone).replace(/[^\d]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {enq.phone}
                    </a>
                  ) : (
                    ""
                  )}
                </td>
                <td>{enq.email || ""}</td>
                <td>{enq.officeLocation || ""}</td>
                <td style={{ maxWidth: 240, overflowWrap: "anywhere" }}>{enq.website || ""}</td>
                <td>{enq.budget || ""}</td>
                <td>{enq.timeline || ""}</td>
                <td>{enq.tripType || ""}</td>
                <td>{enq.vehicle || ""}</td>
                <td>{enq.pickup || ""}</td>
                <td>{enq.drop || ""}</td>
                <td>{enq.date || ""}</td>
                <td>{enq.time || ""}</td>
                <td>{enq.passengers || ""}</td>
                <td style={{ maxWidth: 360, whiteSpace: "pre-wrap" }}>{enq.message || ""}</td>
                <td style={{ maxWidth: 360, overflowWrap: "anywhere" }}>
                  {enq.sourceUrl ? (
                    <a href={enq.sourceUrl} target="_blank" rel="noreferrer">
                      open
                    </a>
                  ) : (
                    ""
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
