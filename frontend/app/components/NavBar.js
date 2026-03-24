"use client";
import Link from "next/link";
import { signOut, signIn } from "next-auth/react";
import { useEffect, useState } from "react";

export default function NavBar() {
  const [user, setUser] = useState(null);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    // Check for JWT user in localStorage
    const token = localStorage.getItem("token");
    if (token) {
      // Optionally, fetch user info from your backend
      fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com"}/api/auth/me`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )
        .then((res) => res.json())
        .then((data) => {
          if (data.user) setUser(data.user);
        });
    } else {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const handler = () => setUser(localStorage.getItem("token"));
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  return (
    <>
      <nav
        id="site-nav"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "calc(16px + 2vh) 24px",
          borderBottom: "1px solid #e5e7eb",
          background: "#ffffffd9",
          backdropFilter: "blur(6px)",
        }}
      >
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            textDecoration: "none",
            color: "#111827",
          }}
        >
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              background:
                "radial-gradient(circle at 30% 30%, #fed7aa 0%, #f97316 55%, #c2410c 100%)",
              boxShadow: "0 4px 12px rgba(249, 115, 22, 0.35)",
            }}
          />
          <span
            style={{
              fontSize: "1.1rem",
              fontWeight: 700,
              letterSpacing: "0.18em",
            }}
          >
            TERRA
          </span>
        </Link>

        <button
          className="navbar-hamburger"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            outline: "none",
            color: "#1f2937",
            fontSize: "1.8rem",
            padding: 8,
            transform: 'translateY(-10px)',
          }}
        >
          {menuOpen ? '\u2715' : '\u2630'}
          {/* × when open, ☰ when closed */}
        </button>

        <div
          className={`navbar-menu${menuOpen ? " open" : ""}`}
         >
          {menuOpen && (
            <button
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
              style={{
                position: 'absolute',
                top: 0,
                right: 8,
                background: 'none',
                border: 'none',
                fontSize: '1.6rem',
                cursor: 'pointer',
                color: '#1f2937',
                padding: 6,
                transform: 'translateY(-8px)'
              }}
            >
              ×
            </button>
          )}
          
        
          <Link
            href="/"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Home
          </Link>
          <Link
            href="/astrobhai"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Astrobhai
          </Link>
          <Link
            href="/web-development"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Web Development
          </Link>
          <Link
            href="/tarot"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Pick a Card Tarot
          </Link>
          <Link
            href="/travel"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Travel
          </Link>
          <Link
            href="/security"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Security
          </Link>
          <Link
            href="/real-estate"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Real Estate
          </Link>
          <Link
            href="/how-to-order"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            How to Order
          </Link>
          <Link
            href="/planetpulse"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Your 2026 Focus
          </Link>
          <Link
            href="/standards"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Standards & Privacy
          </Link>
          <Link
            href="/terms"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Terms & Conditions
          </Link>
          <Link
            href="/privacy"
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
            onClick={() => setMenuOpen(false)}
          >
            Privacy Policy
          </Link>
          <a
            href="#"
            onClick={(e) => {
              if (!user) {
                e.preventDefault();
                setShowAuthPrompt(true);
              } else {
                window.location.href = "/services";
              }
              setMenuOpen(false);
            }}
            style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
          >
            Services
          </a>

          {user ? (
            <>
              <span style={{ color: "#6b7280", fontSize: "0.95rem" }}>
                {user.name} ({user.role})
              </span>
              <Link
                href="/profile"
                style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
              </Link>
              {user.role === "useradmin" && (
                <>
                  <Link
                    href="/services/create"
                    style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Create Service
                  </Link>
                  <Link
                    href="/admin/services"
                    style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Admin Services
                  </Link>
                  <Link
                    href="/admin"
                    style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Admin Dashboard
                  </Link>
                </>
              )}
              <button
                style={{ marginLeft: 16 }}
                onClick={async () => {
                  setMenuOpen(false);
                  localStorage.clear();
                  await signOut({ redirect: false });
                  window.location.href = "/";
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <a href="mailto:himanshu@aheadterra.com" style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0", display: "block" }} onClick={() => setMenuOpen(false)}>
                Email Himanshu
              </a>
              <Link
                href="/login"
                style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
                onClick={() => setMenuOpen(false)}
              >
                Login
              </Link>
              <Link
                href="/signup"
                style={{
                  textDecoration: "none",
                  color: "#ffffff",
                  background: "#111827",
                  padding: "8px 20px",
                  borderRadius: 999,
                  width: "100%",
                  textAlign: "center",
                }}
                onClick={() => setMenuOpen(false)}
              >
                Signup
              </Link>
            </>
          )}
        </div>
      </nav>
      {showAuthPrompt && (
        <div className="auth-modal-backdrop">
          <div className="auth-modal">
            <p
              style={{
                fontWeight: 600,
                fontSize: "1.2rem",
                marginBottom: 20,
              }}
            >
              Please sign up or log in to access services.
            </p>
            <div
              style={{
                display: "flex",
                gap: 12,
                marginBottom: 12,
                justifyContent: "center",
              }}
            >
              <Link
                href={{ pathname: "/login", query: { redirect: "services" } }}
                onClick={() => setShowAuthPrompt(false)}
              >
                <button className="profile-btn profile-btn-outline">Log in</button>
              </Link>
              <Link
                href="/signup"
                onClick={() => setShowAuthPrompt(false)}
              >
                <button className="profile-btn profile-btn-outline">Sign up</button>
              </Link>
            </div>
            <div
              style={{
                margin: "18px 0 8px 0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  flex: 1,
                  height: 1,
                  background: "#e0e7ef",
                  marginRight: 10,
                }}
              />
              <span style={{ color: "#888" }}>or</span>
              <div
                style={{
                  flex: 1,
                  height: 1,
                  background: "#e0e7ef",
                  marginLeft: 10,
                }}
              />
            </div>
            <button
              className="profile-btn profile-btn-google-blue"
              style={{ width: "100%", maxWidth: 350, marginBottom: 18 }}
              onClick={() => {
                setShowAuthPrompt(false);
                signIn("google", { callbackUrl: "/services" });
              }}
            >
              <img
                src="https://developers.google.com/identity/images/g-logo.png"
                alt="Google logo"
                className="profile-google-logo"
              />
              Continue with Google
            </button>
            <button
              className="profile-btn"
              style={{ background: "#eee", color: "#333" }}
              onClick={() => setShowAuthPrompt(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}