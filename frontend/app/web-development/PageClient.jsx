"use client";

import { useCallback, useState } from "react";
import "../profile/profile.css";
import "../globals.css";
import UniversalShareBar from "../components/UniversalShareBar";
import { shareItems } from "../share/data";

const WEBDEV_SHARE_KEYS = [
  "web-development",
  "web-development-2",
  "web-development-3",
];

const webDevShareItems = WEBDEV_SHARE_KEYS.reduce((acc, key) => {
  if (shareItems?.[key]) acc[key] = shareItems[key];
  return acc;
}, {});

const shareChoices = Object.keys(webDevShareItems);

function hostFromUrl(href, isInternal) {
  if (isInternal) return "aheadterra.com";
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0];
  }
}

function LinkCard({ title, href, subtitle, previewImage, isInternal = false }) {
  const host = hostFromUrl(href, isInternal);
  const favicon = `https://www.google.com/s2/favicons?domain=${host}&sz=64`;

  return (
    <a
      href={href}
      target={isInternal ? "_self" : "_blank"}
      rel={isInternal ? undefined : "noopener noreferrer"}
      style={{
        display: "block",
        textDecoration: "none",
        color: "inherit",
        border: "1px solid #dbe3ee",
        borderRadius: 14,
        background: "#fff",
        boxShadow: "0 3px 10px rgba(0,0,0,0.08)",
        overflow: "hidden",
        minHeight: 255,
      }}
    >
      {previewImage ? (
        <img
          src={previewImage}
          alt={title}
          style={{
            width: "100%",
            maxWidth: 1100,
            margin: "0 auto",
            padding: "0 12px",
            height: 126,
            objectFit: "cover",
            display: "block",
            borderBottom: "1px solid #eef2f7",
          }}
        />
      ) : (
        <div
          style={{
            height: 34,
            background: "linear-gradient(90deg,#eef2ff 0%,#f8fafc 100%)",
            borderBottom: "1px solid #eef2f7",
          }}
        />
      )}

      <div style={{ padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <img src={favicon} alt={`${host} favicon`} width={18} height={18} />
          <strong style={{ fontSize: 15.5, lineHeight: 1.35 }}>{title}</strong>
        </div>

        <div
          style={{
            fontSize: 13.5,
            color: "#111827",
            lineHeight: 1.45,
            minHeight: 56,
            marginBottom: 10,
          }}
        >
          {subtitle || "Hire Himanshu Tiwari via AheadTerra / Terra Enterprises"}
        </div>

        <div style={{ fontSize: 12.5, color: "#2563eb", wordBreak: "break-all", marginBottom: 10 }}>
          {host}
        </div>

        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "#0f172a",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: "7px 10px",
            textAlign: "center",
          }}
        >
          Open link ↗
        </div>
      </div>
    </a>
  );
}

const WEB_DEV_FAQS = [
  {
    q: "What web development services does Himanshu Tiwari provide?",
    a: "Himanshu Tiwari provides full-stack MERN and Next.js web development including dashboards, marketplaces, custom portals, API integration, deployment, SEO improvements, and long-term maintenance.",
  },
  {
    q: "Can I hire Himanshu Tiwari on Fiverr, Upwork, or LinkedIn?",
    a: "Yes. You can hire Himanshu Tiwari through Fiverr gigs, Upwork profile/projects, and LinkedIn services listed on the AheadTerra web development page.",
  },
  {
    q: "Do you deploy web apps on Vercel?",
    a: "Yes. Deployment services include Vercel setup, environment configuration, domain routing, performance optimization, and production support.",
  },
  {
    q: "Do you support existing React or Node.js projects?",
    a: "Yes. Support includes bug fixing, refactoring, feature enhancement, API improvements, and performance tuning for existing projects.",
  },
  {
    q: "Do you offer technical SEO for web applications?",
    a: "Yes. Technical SEO services include metadata optimization, Open Graph setup, schema markup, indexing readiness, and Core Web Vitals improvements.",
  },
];

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://service-marketplace-backend.onrender.com";

export default function PageClient({ hireLinks = [] }) {
  const safeHireLinks = Array.isArray(hireLinks) ? hireLinks : [];

  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [quoteNotice, setQuoteNotice] = useState("");

  const [quoteName, setQuoteName] = useState("");
  const [quoteEmail, setQuoteEmail] = useState("");
  const [quotePhone, setQuotePhone] = useState("");
  const [quoteService, setQuoteService] = useState("Web Development (React/Next.js/Node)");
  const [quoteBudget, setQuoteBudget] = useState("");
  const [quoteTimeline, setQuoteTimeline] = useState("");
  const [quoteMessage, setQuoteMessage] = useState("");

  const submitQuote = useCallback(
    async (e) => {
      e?.preventDefault?.();
      setQuoteError("");
      setQuoteNotice("");

      if (!quoteName.trim() || !quoteEmail.trim() || !quotePhone.trim() || !quoteMessage.trim()) {
        setQuoteError("Please fill all required fields.");
        return;
      }

      setQuoteSubmitting(true);
      try {
        const res = await fetch(`${API}/api/enquiries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            enquiryType: "webdev",
            name: quoteName.trim(),
            email: quoteEmail.trim(),
            phone: quotePhone.trim(),
            service: quoteService.trim(),
            budget: quoteBudget.trim(),
            timeline: quoteTimeline.trim(),
            message: quoteMessage.trim(),
            source: "web-development",
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);

        setQuoteNotice(data?.message || "Quote request submitted successfully.");
        setQuoteName("");
        setQuoteEmail("");
        setQuotePhone("");
        setQuoteService("Web Development (React/Next.js/Node)");
        setQuoteBudget("");
        setQuoteTimeline("");
        setQuoteMessage("");
      } catch (err) {
        setQuoteError(err?.message || "Quote submit failed. Please try again.");
      } finally {
        setQuoteSubmitting(false);
      }
    },
    [quoteName, quoteEmail, quotePhone, quoteService, quoteBudget, quoteTimeline, quoteMessage]
  );

  return (
    <main className="profile-main home-main webdev-page-fix" style={{ color: "#111827" }}>
      <div className="home-container" style={{ flexDirection: "column", padding: 0, maxWidth: "100%" }}>
        <div className="home-row webdev-row" style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
          <div className="home-image-col webdev-image-col">
            <img
              src="/images/Himanshu-Tiwari.png"
              alt="Himanshu Tiwari - Full Stack Developer"
              className="home-hero-image"
              style={{ width: "100%", height: "auto", objectFit: "contain", display: "block", margin: 0 }}
            />
          </div>

          <div className="home-content-col">
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
              <div style={{ textAlign: "right" }}>
                <p style={{ margin: "0 0 6px 0", fontSize: 16, color: "#111827" }}>
                  Share Terra with someone who’d love web development support:
                </p>
                <UniversalShareBar
                  shareChoices={shareChoices}
                  shareImages={webDevShareItems}
                  shareBaseUrl="https://aheadterra.com/share"
                />
                <p style={{ margin: "8px 0 0 0", fontSize: 14, color: "#111827" }}>
                  Contact:{" "}
                  <a href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2" }}>
                    Email Himanshu
                  </a>
                </p>
              </div>
            </div>

            <h2>Himanshu Tiwari: MERN/Next.js Developer</h2>
            <p>
              <strong>Build your next web app with an experienced B.Tech + M.Tech computer science engineer.</strong>
            </p>
            <p>
              15+ years in software services, specializing in MERN/Next.js for scalable dashboards, marketplaces, portals, APIs, and business platforms.
            </p>

            <h3>Key Services</h3>
            <ul>
              <li>Custom dashboards, portals, and marketplaces</li>
              <li>API integration, authentication, and cloud deployment</li>
              <li>Performance tuning, maintenance, and technical consulting</li>
            </ul>

            <div style={{ marginTop: 16, padding: 14, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Hire me</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
                {safeHireLinks.map((link, idx) => (
                  <LinkCard
                    key={link?.href || idx}
                    href={link?.href || "#"}
                    title={link?.fetchedTitle || link?.title || "Profile"}
                    subtitle={link?.fetchedDescription || link?.subtitle}
                    previewImage={link?.fetchedImage}
                    isInternal={!!link?.isInternal}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="home-row webdev-row" style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
          <div className="home-image-col webdev-image-col">
            <img src="/images/webdeveloper1.jpeg" alt="React and Node.js services" className="home-hero-image" style={{ width: "100%", height: "auto", display: "block", margin: 0 }} />
          </div>
          <div className="home-content-col">
            <h2>React + Node.js Full-Stack Delivery</h2>
            <ul>
              <li>Next.js + React UI with reusable components and responsive layouts</li>
              <li>Node.js/Express APIs with auth, validation, and clean architecture</li>
              <li>MongoDB/PostgreSQL integration, performance tuning, and secure deployments</li>
            </ul>
          </div>
        </div>

        <div className="home-row webdev-row" style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
          <div className="home-image-col webdev-image-col">
            <img src="/images/career.jpg" alt="Vercel deployment and scaling" className="home-hero-image" style={{ width: "100%", height: "auto", display: "block", margin: 0 }} />
          </div>
          <div className="home-content-col">
            <h2>Vercel, SEO, Performance & Long-Term Support</h2>
            <ul>
              <li>Production deployment on Vercel with domain, env, and routing setup</li>
              <li>Core Web Vitals optimization, metadata/OG setup, and technical SEO</li>
              <li>Maintenance, bug fixes, enhancements, and scaling support for business apps</li>
            </ul>
          </div>
        </div>

        <div className="home-row webdev-row" style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
          <div className="home-image-col webdev-image-col">
            <img src="/images/layout.png" alt="Google Apps Script projects and automation" className="home-hero-image" style={{ width: "100%", height: "auto", display: "block", margin: 0 }} />
          </div>
          <div className="home-content-col">
            <h2>50+ Google Apps Script Projects Delivered</h2>
            <ul>
              <li>Google Sheets automation, custom formulas, report generation</li>
              <li>Gmail triggers, notifications, and scheduled task runners</li>
              <li>Drive/Docs/Calendar integrations and approval workflows</li>
              <li>Custom dashboards and business process scripting</li>
            </ul>
          </div>
        </div>

        <div className="home-row webdev-row" style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
          <div className="home-image-col webdev-image-col">
            <img src="/images/typing1.JPG" alt="Automation and data scraping services" className="home-hero-image" style={{ width: "100%", height: "auto", display: "block", margin: 0 }} />
          </div>
          <div className="home-content-col">
            <h2>Automation & Data Scraping (PhantomJS + Node.js)</h2>
            <ul>
              <li>Web automation scripts for repetitive operations</li>
              <li>Data scraping pipelines with parsing, cleanup, and export</li>
              <li>PhantomJS/Node.js based browser scripting workflows</li>
              <li>CSV/JSON/API-ready output for downstream analytics</li>
            </ul>
          </div>
        </div>

        <div className="home-row webdev-row" style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
          <div className="home-image-col webdev-image-col">
            <img
              src="/images/Himanshu-Tiwari1.jpg"
              alt="Himanshu Tiwari - Project Quote"
              className="home-hero-image"
              style={{ width: "100%", height: "auto", objectFit: "contain", display: "block", margin: 0 }}
            />
          </div>

          <div className="home-content-col">
            <h2>Himanshu Tiwari: MERN/Next.js Developer</h2>
            <h3>Get a Project Quote</h3>
            <p>
              Email: <a href="mailto:himanshu@aheadterra.com">himanshu@aheadterra.com</a>
            </p>

            <form
              onSubmit={submitQuote}
              style={{
                display: "grid",
                gap: 10,
                maxWidth: 640,
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 14,
              }}
            >
              <label>
                Name
                <input name="name" value={quoteName} onChange={(e) => setQuoteName(e.target.value)} required style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }} />
              </label>

              <label>
                Email
                <input type="email" name="email" value={quoteEmail} onChange={(e) => setQuoteEmail(e.target.value)} required style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }} />
              </label>

              <label>
                WhatsApp / Phone
                <input name="phone" value={quotePhone} onChange={(e) => setQuotePhone(e.target.value)} required style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }} />
              </label>

              <label>
                Service Needed
                <select name="service" value={quoteService} onChange={(e) => setQuoteService(e.target.value)} style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }}>
                  <option>Web Development (React/Next.js/Node)</option>
                  <option>Google Apps Script Automation</option>
                  <option>Data Scraping / PhantomJS Automation</option>
                  <option>Maintenance / SEO / Performance</option>
                  <option>Other Software Development</option>
                  <option>General Consultation</option>
                  <option>Other</option>
                </select>
              </label>

              <label>
                Budget (optional)
                <input name="budget" value={quoteBudget} onChange={(e) => setQuoteBudget(e.target.value)} style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }} />
              </label>

              <label>
                Timeline (optional)
                <input name="timeline" value={quoteTimeline} onChange={(e) => setQuoteTimeline(e.target.value)} style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }} />
              </label>

              <label>
                Project Details
                <textarea name="message" rows={5} value={quoteMessage} onChange={(e) => setQuoteMessage(e.target.value)} required style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }} />
              </label>

              {quoteError ? <div style={{ color: "#8a1f1f" }}>{quoteError}</div> : null}
              {quoteNotice ? <div style={{ color: "#1b4332" }}>{quoteNotice}</div> : null}

              <button type="submit" disabled={quoteSubmitting}>
                {quoteSubmitting ? "Submitting..." : "Submit Quote"}
              </button>
            </form>
          </div>
        </div>

        <div className="home-row webdev-row" style={{ background: "#f3f4f6" }}>
          <div className="home-image-col webdev-image-col">
            <img
              src="/images/Himanshu-Tiwari.jpg"
              alt="Web Development FAQ"
              className="home-hero-image"
              style={{ width: "100%", height: "auto", objectFit: "contain", display: "block", margin: 0 }}
            />
          </div>

          <div className="home-content-col">
            <h2>Himanshu Tiwari: MERN/Next.js Developer</h2>
            <h3>Web Development FAQ</h3>
            <div style={{ display: "grid", gap: 10 }}>
              {WEB_DEV_FAQS.map((item, idx) => (
                <div key={`${item.q}-${idx}`} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12 }}>
                  <strong>{item.q}</strong>
                  <p style={{ marginTop: 8 }}>{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .webdev-page-fix,
        .webdev-page-fix .home-container {
          width: 100% !important;
          max-width: 100% !important;
        }

        /* Do not override home desktop ratio */
        .webdev-page-fix .webdev-row {
          align-items: stretch;
        }

        .webdev-page-fix .webdev-image-col {
          min-width: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
        }

        .webdev-page-fix .webdev-image-col img {
          width: 100% !important;
          height: auto !important;
          max-width: 100% !important;
          display: block !important;
          object-fit: contain !important;
        }

        .webdev-page-fix .home-content-col {
          min-width: 0 !important;
          overflow: visible !important;
          box-sizing: border-box !important;
          color: #111827 !important;
        }

        .webdev-page-fix .home-content-col h1,
        .webdev-page-fix .home-content-col h2,
        .webdev-page-fix .home-content-col h3,
        .webdev-page-fix .home-content-col p,
        .webdev-page-fix .home-content-col li,
        .webdev-page-fix .home-content-col ul,
        .webdev-page-fix .home-content-col ol,
        .webdev-page-fix .home-content-col label,
        .webdev-page-fix .home-content-col strong,
        .webdev-page-fix .home-content-col span {
          color: #111827 !important;
          text-align: left !important;
          white-space: normal !important;
          word-break: break-word !important;
          overflow-wrap: anywhere !important;
          max-width: 100% !important;
        }

        /* Mobile only */
        @media (max-width: 900px) {
          .webdev-page-fix .webdev-row {
            display: block !important;
          }

          .webdev-page-fix .webdev-row .webdev-image-col,
          .webdev-page-fix .webdev-row .home-content-col {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
          }

          .webdev-page-fix .home-content-col {
            padding: 14px 16px !important;
          }

          .webdev-page-fix .home-content-col h2 {
            font-size: 34px !important;
            line-height: 1.2 !important;
          }
        }
      `}</style>
    </main>
  );
}
