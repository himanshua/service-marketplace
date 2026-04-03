"use client";

import { useMemo, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export default function PageClient() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    officeLocation: "",
    budget: "",
    timeline: "",
    message: "",
    sourceUrl: "",
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState({ type: "", text: "" });

  const canSubmit = useMemo(() => {
    return (
      !loading &&
      form.name.trim().length >= 2 &&
      form.phone.trim().length >= 7 &&
      form.message.trim().length >= 10
    );
  }, [form, loading]);

  const onChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;

    setLoading(true);
    setResult({ type: "", text: "" });

    try {
      const payload = {
        enquiryType: "webdev",
        source: "web-development",
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        officeLocation: form.officeLocation.trim(),
        budget: form.budget.trim(),
        timeline: form.timeline.trim(),
        message: form.message.trim(),
        sourceUrl:
          form.sourceUrl.trim() ||
          (typeof window !== "undefined" ? window.location.href : ""),
      };

      const res = await fetch(`${API_BASE}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data?.message || "Failed to send enquiry.");
      }

      setResult({
        type: "success",
        text: data?.message || "Thanks! Your enquiry was sent.",
      });

      setForm({
        name: "",
        phone: "",
        email: "",
        officeLocation: "",
        budget: "",
        timeline: "",
        message: "",
        sourceUrl: "",
      });
    } catch (err) {
      setResult({
        type: "error",
        text: err?.message || "Unable to send enquiry right now.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="webdev-page-fix">
      <div className="home-container" style={{ padding: "16px 12px 28px" }}>
        <div className="home-row" style={{ border: "1px solid #dbe3ee", background: "#fff" }}>
          <div className="home-image-col">
            <img
              src="https://aheadterra.com/images/Himanshu-Tiwari.png"
              alt="Himanshu Tiwari MERN/Next.js Developer"
              style={{ width: "100%", height: "auto", display: "block" }}
            />
          </div>

          <div className="home-content-col" style={{ padding: 24 }}>
            <h2 style={{ color: "#1f6fca", marginTop: 0 }}>
              Himanshu Tiwari: MERN/Next.js Developer
            </h2>

            <p style={{ fontSize: 20, fontWeight: 700 }}>
              Build your next web app with an experienced B.Tech + M.Tech computer science engineer.
            </p>

            <p style={{ fontSize: 34, lineHeight: 1.45 }}>
              15+ years in software services, specializing in MERN/Next.js for scalable dashboards,
              marketplaces, portals, APIs, and business platforms.
            </p>

            <h3>Key Services</h3>
            <ul style={{ lineHeight: 1.5 }}>
              <li>Custom dashboards, portals, and marketplaces</li>
              <li>API integration, authentication, and cloud deployment</li>
              <li>Performance tuning, maintenance, and technical consulting</li>
            </ul>

            <div
              style={{
                marginTop: 16,
                border: "1px solid #dbe3ee",
                borderRadius: 12,
                padding: 14,
                background: "#f8fbff",
              }}
            >
              <h3 style={{ marginTop: 0 }}>Hire me</h3>

              <form onSubmit={onSubmit} style={{ display: "grid", gap: 10 }}>
                <input
                  placeholder="Your name *"
                  value={form.name}
                  onChange={onChange("name")}
                  required
                />
                <input
                  placeholder="Phone / WhatsApp *"
                  value={form.phone}
                  onChange={onChange("phone")}
                  required
                />
                <input
                  placeholder="Email (optional)"
                  value={form.email}
                  onChange={onChange("email")}
                />
                <input
                  placeholder="Office/base (optional)"
                  value={form.officeLocation}
                  onChange={onChange("officeLocation")}
                />
                <input
                  placeholder="Budget (optional)"
                  value={form.budget}
                  onChange={onChange("budget")}
                />
                <input
                  placeholder="Timeline (optional)"
                  value={form.timeline}
                  onChange={onChange("timeline")}
                />
                <textarea
                  rows={5}
                  placeholder="Project requirement * (min 10 chars)"
                  value={form.message}
                  onChange={onChange("message")}
                  required
                />
                <input
                  placeholder="Source URL (optional)"
                  value={form.sourceUrl}
                  onChange={onChange("sourceUrl")}
                />

                <button type="submit" disabled={!canSubmit}>
                  {loading ? "Sending..." : "Send Enquiry"}
                </button>
              </form>

              {!!result.text && (
                <p
                  style={{
                    marginTop: 10,
                    color: result.type === "success" ? "#15803d" : "#b91c1c",
                  }}
                >
                  {result.text}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .webdev-page-fix input,
        .webdev-page-fix textarea,
        .webdev-page-fix button {
          width: 100%;
          box-sizing: border-box;
          border-radius: 8px;
          padding: 10px 12px;
          border: 1px solid #cfd8e3;
          font: inherit;
        }

        .webdev-page-fix button {
          background: #1f6fca;
          color: #fff;
          border: none;
          font-weight: 700;
          cursor: pointer;
        }

        .webdev-page-fix button:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        /* Keep desktop behavior from home classes */
        .webdev-page-fix .home-row {
          display: flex;
          align-items: stretch;
        }

        .webdev-page-fix .home-image-col img {
          width: 100%;
          height: auto;
          display: block;
        }

        /* Mobile safety only */
        @media (max-width: 900px) {
          .webdev-page-fix .home-row {
            display: block !important;
          }

          .webdev-page-fix .home-image-col,
          .webdev-page-fix .home-content-col {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
          }

          .webdev-page-fix .home-content-col {
            padding: 14px 16px !important;
            overflow: visible !important;
          }

          .webdev-page-fix .home-content-col h1,
          .webdev-page-fix .home-content-col h2,
          .webdev-page-fix .home-content-col h3,
          .webdev-page-fix .home-content-col p,
          .webdev-page-fix .home-content-col li {
            text-align: left !important;
            white-space: normal !important;
            overflow-wrap: anywhere !important;
            word-break: break-word !important;
          }
        }
      `}</style>
    </main>
  );
}