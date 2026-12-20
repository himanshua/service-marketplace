"use client";
// filepath: c:\Users\Dell\Documents\ServiceMarketplace\frontend\app\login\LoginClient.jsx
import { useState, useEffect } from "react";
import { useSession, signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import "./login.css";
import { storeBrowserAheadTerraJwt } from "../../lib/cmsEndpoints";

const API = (process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com").replace(/\/+$/, "");

export default function LoginClient() {
  const router = useRouter();
  const { data: session } = useSession();
  const [form, setForm] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        storeBrowserAheadTerraJwt(window, data.token);
        const tokenStored = localStorage.getItem("token") === data.token;
        console.info("[AheadTerra Auth] login response", { ok: res.ok, tokenStored, role: data?.user?.role || null });
        if (!tokenStored) {
          setMessage("Login succeeded, but the browser could not retain the session. Enable local storage and try again.");
          return;
        }
        const requested = new URLSearchParams(window.location.search).get("redirect") || "";
        const safeRedirect = data?.user?.role === "useradmin" && requested === "/admin/blog" ? requested : "";
        window.location.href = safeRedirect || (data?.user?.role === "useradmin" ? "/print" : "/");
      } else {
        setMessage(data.message || "Login failed");
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (session?.user && !localStorage.getItem("token")) {
      setSigningIn(true);
      fetch(`${API}/api/auth/google-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: session.user.email,
          name: session.user.name,
          image: session.user.image,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.token) {
            storeBrowserAheadTerraJwt(window, data.token);
            const requested = new URLSearchParams(window.location.search).get("redirect") || "";
            window.location.href = requested === "/admin/blog" ? requested : "/";
          }
        });
    }
  }, [session]);

  if (signingIn) {
    return <main className="login-main">Signing you in...</main>;
  }

  return (
    <main className="login-main">
      <div className="login-container">
        <div className="login-form-col">
          <h1 className="login-title">Log In</h1>
          <p className="login-subtitle">
            New here?{" "}
            <Link href="/signup" className="login-link">
              Sign Up
            </Link>
          </p>
          <form onSubmit={handleSubmit} className="login-form">
            <input
              name="email"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              required
              className="login-input"
            />
            <input
              name="password"
              type="password"
              placeholder="Password"
              value={form.password}
              onChange={handleChange}
              required
              className="login-input"
            />
            <button type="submit" disabled={loading} className="login-btn">
              {loading ? "Logging in..." : "Log In"}
            </button>
          </form>
          {message && <p className="login-message">{message}</p>}
        </div>
        <div className="login-social-col">
          <div className="login-or-row">
            <div className="login-or-line" />
            <span className="login-or-text">or</span>
            <div className="login-or-line" />
          </div>
          <button className="login-google-btn" onClick={() => signIn("google")}>
            <img
              src="https://developers.google.com/identity/images/g-logo.png"
              alt="Google logo"
              className="login-google-logo"
            />
            Continue with Google
          </button>
        </div>
      </div>
    </main>
  );
}