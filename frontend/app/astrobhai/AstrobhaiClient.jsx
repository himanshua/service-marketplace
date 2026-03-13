"use client";

import { useEffect, useMemo, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import Link from "next/link";
import "../profile/profile.css";
import "../globals.css";

const API = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";

export default function AstrobhaiClient() {
  const { data: session, status } = useSession();
  const isLoggedIn = status === "authenticated";

  const sessionName = useMemo(() => (session?.user?.name ? String(session.user.name) : ""), [session]);
  const sessionEmail = useMemo(() => (session?.user?.email ? String(session.user.email) : ""), [session]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!isLoggedIn) return;
    if (sessionName) {
      setName((current) => (String(current || "").trim() ? current : sessionName));
    }
    if (sessionEmail) {
      setEmail((current) => (String(current || "").trim() ? current : sessionEmail));
    }
  }, [isLoggedIn, sessionName, sessionEmail]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim();
    const cleanPhone = String(phone || "").trim();
    const cleanQuestion = String(question || "").trim();

    if (!cleanName || cleanName.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(cleanEmail)) {
      setError("Please enter a valid email.");
      return;
    }
    if (!cleanQuestion || cleanQuestion.length < 10) {
      setError("Please write your question (at least 10 characters). ");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType: "psychic",
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          message: cleanQuestion,
          sourceUrl: typeof window !== "undefined" ? window.location.href : "https://aheadterra.com/astrobhai",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Unable to send your message right now. Please try again.");
        return;
      }

      setNotice(data?.message || "Thanks! Your message was sent.");
      setQuestion("");
      if (!isLoggedIn) {
        setName("");
        setEmail("");
      }
      setPhone("");
    } catch (err) {
      console.error("Astrobhai lead submit failed", err);
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <section
          style={{
            borderBottom: "2px solid #bdbdbd",
            background: "#fff",
            padding: "22px 20px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 180px) 1fr",
              gap: 18,
              alignItems: "center",
              maxWidth: 980,
              margin: "0 auto",
            }}
          >
            <a href="/images/astrobhai.JPG" target="_blank" rel="noopener noreferrer" title="Open full image">
              <img
                src="/images/astrobhai.JPG"
                alt="Astrobhai — Himanshu Tiwari"
                style={{
                  width: 180,
                  height: 180,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "1px solid #e5e7eb",
                  cursor: "zoom-in",
                }}
              />
            </a>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <h1 style={{ margin: 0, fontSize: 44, letterSpacing: "0.01em" }}>Astrobhai</h1>
              <div style={{ fontSize: 20, color: "#374045", fontWeight: 650 }}>
                Psychic • Tarot • Astrology — Himanshu Tiwari
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "6px 12px",
                    borderRadius: 999,
                    background: "#e7f7ef",
                    border: "1px solid #b7e4c7",
                    color: "#1b4332",
                    fontWeight: 800,
                    fontSize: 14,
                  }}
                >
                  Online
                </span>
                <span style={{ color: "#4a6071", fontSize: 14 }}>
                  Formerly on Nebula (asknebula.com) as <strong>Astrobhai</strong>
                </span>
              </div>

              <div style={{ color: "#1f2a44", lineHeight: 1.65, maxWidth: 780 }}>
                <p style={{ margin: 0 }}>
                  If you found me on Nebula: you can now connect with me directly here. I’ve handled <strong>thousands of private chat sessions</strong> over the years.
                </p>
                <p style={{ margin: "10px 0 0 0", fontSize: 14, color: "#4a6071" }}>
                  Note: AheadTerra is independent and not affiliated with or endorsed by Nebula.
                </p>
              </div>

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <a
                  href="#start-chat"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "12px 18px",
                    borderRadius: 999,
                    background: "#0d47a1",
                    color: "#fff",
                    textDecoration: "none",
                    fontWeight: 900,
                    border: "1px solid #0d47a1",
                  }}
                >
                  Start chat
                </a>
                <a
                  href="https://www.fiverr.com/himanshutiwari"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "12px 18px",
                    borderRadius: 999,
                    background: "#fff",
                    color: "#0d47a1",
                    textDecoration: "none",
                    fontWeight: 900,
                    border: "1px solid #cbd6e2",
                  }}
                >
                  Fiverr profile
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="start-chat" style={{ padding: "22px 20px", background: "#fff" }}>
          <div style={{ maxWidth: 980, margin: "0 auto" }}>
            <h2 style={{ marginTop: 0 }}>Ask your question</h2>
            <p style={{ marginTop: 6, color: "#4a6071", lineHeight: 1.6 }}>
              Enter your name + email and send your question. I’ll get an email instantly and reply back.
              {" "}
              {!isLoggedIn ? (
                <>
                  You can also{" "}
                  <button
                    type="button"
                    onClick={() => signIn("google", { callbackUrl: "/astrobhai" })}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      color: "#1976d2",
                      textDecoration: "underline",
                      cursor: "pointer",
                      fontWeight: 800,
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      focusable="false"
                      style={{ flex: "0 0 auto" }}
                    >
                      <path
                        fill="currentColor"
                        d="M12 10.2v3.9h5.45c-.22 1.41-1.62 4.14-5.45 4.14-3.28 0-5.95-2.72-5.95-6.07S8.72 6.2 12 6.2c1.87 0 3.12.8 3.84 1.5l2.62-2.52C16.86 3.66 14.66 2.5 12 2.5 6.99 2.5 2.9 6.59 2.9 11.6S6.99 20.7 12 20.7c6.1 0 8.05-4.28 8.05-6.5 0-.44-.05-.78-.11-1.11H12z"
                      />
                    </svg>
                    continue with Google
                  </button>
                  {" "}to auto-fill.
                </>
              ) : null}
            </p>

            <form onSubmit={submit} style={{ marginTop: 14, display: "grid", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                <label style={{ display: "grid", gap: 6 }}>
                  <span style={{ fontWeight: 800, color: "#1f2a44" }}>Your name</span>
                  <input
                    name="name"
                    autoComplete="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd6e2",
                      outline: "none",
                    }}
                  />
                </label>

                <label style={{ display: "grid", gap: 6 }}>
                  <span style={{ fontWeight: 800, color: "#1f2a44" }}>Email (required)</span>
                  <input
                    name="email"
                    autoComplete="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    inputMode="email"
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd6e2",
                      outline: "none",
                    }}
                  />
                </label>

                <label style={{ display: "grid", gap: 6 }}>
                  <span style={{ fontWeight: 800, color: "#1f2a44" }}>WhatsApp / phone (optional)</span>
                  <input
                    name="tel"
                    autoComplete="tel"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9336254564"
                    inputMode="tel"
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd6e2",
                      outline: "none",
                    }}
                  />
                </label>
              </div>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 800, color: "#1f2a44" }}>Your question</span>
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Write your question (relationships, career, life path, timelines, etc.)"
                  rows={6}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid #cbd6e2",
                    outline: "none",
                    resize: "vertical",
                  }}
                />
              </label>

              {error ? (
                <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ffb4b4", background: "#fff5f5", color: "#8a1f1f" }}>
                  {error}
                </div>
              ) : null}
              {notice ? (
                <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #b7e4c7", background: "#e7f7ef", color: "#1b4332" }}>
                  {notice}
                </div>
              ) : null}

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: "12px 18px",
                    borderRadius: 999,
                    border: "1px solid #0d47a1",
                    background: submitting ? "#0d47a1cc" : "#0d47a1",
                    color: "#fff",
                    fontWeight: 950,
                    cursor: submitting ? "not-allowed" : "pointer",
                  }}
                >
                  {submitting ? "Sending…" : "Send question"}
                </button>

                <span style={{ color: "#4a6071", fontSize: 14 }}>
                  Prefer Fiverr? {" "}
                  <a
                    href="https://www.fiverr.com/himanshutiwari"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                  >
                    Message me there
                  </a>
                  .
                </span>
              </div>
            </form>

            <div style={{ marginTop: 22, color: "#4a6071", fontSize: 14, lineHeight: 1.6 }}>
              <div style={{ fontWeight: 900, color: "#1f2a44", marginBottom: 6 }}>Quick note for Nebula clients</div>
              <p style={{ margin: 0 }}>
                Search terms you can use to find this page: <strong>Astrobhai</strong>, <strong>Nebula psychic Astrobhai</strong>, <strong>Himanshu Tiwari Astrobhai</strong>.
              </p>
              <p style={{ margin: "10px 0 0 0" }}>
                Back to <Link href="/" style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}>Home</Link>.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
