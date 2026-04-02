"use client";
import { useEffect, useState } from "react";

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
            color: "#475569",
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
  const [quoteName, setQuoteName] = useState("");
  const [quoteEmail, setQuoteEmail] = useState("");
  const [quotePhone, setQuotePhone] = useState("");
  const [quoteService, setQuoteService] = useState("Web Development (React/Next.js/Node)");
  const [quoteMessage, setQuoteMessage] = useState("");
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [quoteNotice, setQuoteNotice] = useState("");

  const submitQuote = async (e) => {
    e.preventDefault();
    setQuoteError("");
    setQuoteNotice("");

    const name = String(quoteName || "").trim();
    const email = String(quoteEmail || "").trim();
    const phone = String(quotePhone || "").trim();
    const service = String(quoteService || "").trim();
    const message = String(quoteMessage || "").trim();

    const formattedMessage = [service ? `Service: ${service}` : null, message]
      .filter(Boolean)
      .join("\n\n");

    if (!name || name.length < 2) return setQuoteError("Please enter your name.");
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(email)) {
      return setQuoteError("Please enter a valid email.");
    }
    if (!phone) return setQuoteError("Please enter phone/WhatsApp.");
    if (!message || message.length < 10) {
      return setQuoteError("Please write project details (at least 10 characters).");
    }

    setQuoteSubmitting(true);
    try {
      const res = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType: "webdev",
          name,
          email,
          phone,
          message: formattedMessage,
          sourceUrl:
            typeof window !== "undefined"
              ? window.location.href
              : "https://aheadterra.com/web-development",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setQuoteError(data?.message || "Unable to send your quote request right now.");
        return;
      }

      setQuoteNotice(data?.message || "Thanks! Your quote request was sent.");
      setQuoteName("");
      setQuoteEmail("");
      setQuotePhone("");
      setQuoteMessage("");
    } catch (err) {
      console.error("Web-dev quote submit failed", err);
      setQuoteError("Network error. Please try again.");
    } finally {
      setQuoteSubmitting(false);
    }
  };

  // mobile-first to avoid first paint desktop on phones
  const [isMobile, setIsMobile] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const apply = () => setIsMobile(mq.matches);

    apply(); // IMPORTANT: run once on mount

    if (mq.addEventListener) mq.addEventListener("change", apply);
    else mq.addListener(apply);

    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", apply);
      else mq.removeListener(apply);
    };
  }, []);

  const safeHireLinks = Array.isArray(hireLinks) ? hireLinks : [];

  return (
    <>
      <main className="home-main">
        <div className="home-container">
          {/* Row 1 */}
          <div style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
            <div
              className="home-image-col"
              style={{
                minWidth: "300px",
                maxWidth: "300px",
                width: "300px",
                justifyContent: "flex-start",
                alignItems: "stretch",
                padding: 0,
              }}
            >
              <img
                src="/images/Himanshu-Tiwari.png"
                alt="Himanshu Tiwari - Full Stack Developer"
                className="home-hero-image"
                style={{ width: "100%", height: "auto", objectFit: "contain", display: "block", margin: 0 }}
              />
            </div>

            <div className="home-content-col">
              <h2>Himanshu Tiwari: MERN/Next.js Developer</h2>

              <p><strong>Build your next web app with an experienced B.Tech + M.Tech computer science engineer.</strong></p>
              <p>15+ years in software services, specializing in MERN/Next.js for scalable dashboards, marketplaces, portals, APIs, and business platforms.</p>

              <h3>Key Services</h3>
              <ul>
                <li>Custom dashboards, portals, and marketplaces</li>
                <li>API integration, authentication, and cloud deployment</li>
                <li>Performance tuning, maintenance, and technical consulting</li>
              </ul>

              <div style={{ marginTop: 16, padding: 14, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12 }}>
                <div style={{ fontWeight: 700, marginBottom: 10 }}>Hire me</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
                  {safeHireLinks.map((link) => (
                    <LinkCard
                      key={link.href}
                      href={link.href}
                      title={link.fetchedTitle || link.title}
                      subtitle={link.fetchedDescription || link.subtitle}
                      previewImage={link.fetchedImage}
                      isInternal={link.isInternal}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Row 2 */}
          <div style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
            <div className="home-image-col" style={{ minWidth: "300px", maxWidth: "300px", width: "300px", padding: 0 }}>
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

          {/* Row 3 */}
          <div style={{ background: "#f3f4f6" }}>
            <div className="home-image-col" style={{ minWidth: "300px", maxWidth: "300px", width: "300px", padding: 0 }}>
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

          {/* Row 4: Google Apps Script */}
          <div style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
            <div className="home-image-col" style={{ minWidth: "300px", maxWidth: "300px", width: "300px", padding: 0 }}>
              <img
                src="/images/webdeveloper1.jpeg"
                alt="Google Apps Script projects and automation"
                className="home-hero-image"
                style={{ width: "100%", height: "auto", display: "block", margin: 0 }}
              />
            </div>
            <div className="home-content-col">
              <h2>50+ Google Apps Script Projects Delivered</h2>
              <p>
                I have built 50+ Google Apps Script solutions for business workflow automation and productivity.
              </p>
              <ul>
                <li>Google Sheets automation, custom formulas, report generation</li>
                <li>Gmail triggers, notifications, and scheduled task runners</li>
                <li>Drive/Docs/Calendar integrations and approval workflows</li>
                <li>Custom dashboards and business process scripting</li>
              </ul>
            </div>
          </div>

          {/* Row 5: Automation & Scraping */}
          <div style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
            <div className="home-image-col" style={{ minWidth: "300px", maxWidth: "300px", width: "300px", padding: 0 }}>
              <img
                src="/images/career.jpg"
                alt="Automation and data scraping services"
                className="home-hero-image"
                style={{ width: "100%", height: "auto", display: "block", margin: 0 }}
              />
            </div>
            <div className="home-content-col">
              <h2>Automation & Data Scraping (PhantomJS + Node.js)</h2>
              <p>
                I also build automation systems and data extraction pipelines for structured business use-cases.
              </p>
              <ul>
                <li>Web automation scripts for repetitive operations</li>
                <li>Data scraping pipelines with parsing, cleanup, and export</li>
                <li>PhantomJS/Node.js based browser scripting workflows</li>
                <li>CSV/JSON/API-ready output for downstream analytics</li>
              </ul>
            </div>
          </div>

          {/* Contact row */}
          <div style={{ background: "#f3f4f6" }}>
            <div className="home-content-col">
              <h2>Get a Project Quote</h2>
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
                  <input
                    name="name"
                    value={quoteName}
                    onChange={(e) => setQuoteName(e.target.value)}
                    required
                    style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }}
                  />
                </label>

                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    value={quoteEmail}
                    onChange={(e) => setQuoteEmail(e.target.value)}
                    required
                    style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }}
                  />
                </label>

                <label>
                  WhatsApp / Phone
                  <input
                    name="phone"
                    value={quotePhone}
                    onChange={(e) => setQuotePhone(e.target.value)}
                    required
                    style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }}
                  />
                </label>

                <label>
                  Service Needed
                  <select
                    name="service"
                    value={quoteService}
                    onChange={(e) => setQuoteService(e.target.value)}
                    style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }}
                  >
                    <option>Web Development (React/Next.js/Node)</option>
                    <option>Google Apps Script Automation</option>
                    <option>Data Scraping / PhantomJS Automation</option>
                    <option>Maintenance / SEO / Performance</option>
                  </select>
                </label>

                <label>
                  Project Details
                  <textarea
                    name="message"
                    rows={5}
                    value={quoteMessage}
                    onChange={(e) => setQuoteMessage(e.target.value)}
                    required
                    style={{ width: "100%", marginTop: 4, padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }}
                  />
                </label>

                {quoteError ? <div style={{ color: "#8a1f1f" }}>{quoteError}</div> : null}
                {quoteNotice ? <div style={{ color: "#1b4332" }}>{quoteNotice}</div> : null}

                <button type="submit" className="profile-btn" style={{ marginLeft: 0, width: "fit-content" }} disabled={quoteSubmitting}>
                  {quoteSubmitting ? "Sending…" : "Send Quote Request"}
                </button>
              </form>
            </div>
          </div>
        </div>

        <section style={{ background: "#f3f4f6", padding: "30px 0", borderTop: "2px solid #bdbdbd" }}>
          <h2>FAQs</h2>
          <div className="faq-accordion">
            <h3 className="faq-title">Web Development FAQs</h3>
            <div className="faq-list">
              {WEB_DEV_FAQS.map((item) => (
                <details className="faq-item" key={item.q}>
                  <summary className="faq-summary">{item.q}</summary>
                  <div className="faq-answer">{item.a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}