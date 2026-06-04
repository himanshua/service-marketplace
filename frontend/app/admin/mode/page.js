"use client";

import { useState, useEffect } from "react";

const PASSKEY = "3366";

export default function ModeManagementPage() {
  const [passInput, setPassInput] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentMode, setCurrentMode] = useState("live");
  const [modeFile, setModeFile] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    // Check if user already authenticated in this session
    const stored = localStorage.getItem("modeAdminAuth");
    if (stored === "true") {
      setIsAuthenticated(true);
      fetchCurrentMode();
    }
  }, []);

  const fetchCurrentMode = async () => {
    try {
      const response = await fetch("/api/admin/mode");
      const data = await response.json();
      setCurrentMode(data?.mode || "live");
      setModeFile(data?.configPath || "");
    } catch (error) {
      console.error("Failed to fetch mode:", error);
    }
  };

  const handlePassSubmit = (e) => {
    e.preventDefault();
    if (passInput === PASSKEY) {
      setIsAuthenticated(true);
      localStorage.setItem("modeAdminAuth", "true");
      setPassInput("");
      setMessage("✓ Access granted");
      setTimeout(() => setMessage(""), 2000);
      fetchCurrentMode();
    } else {
      setMessage("✗ Wrong code. Try again.");
      setPassInput("");
      setTimeout(() => setMessage(""), 2000);
    }
  };

  const handleModeToggle = async () => {
    const newMode = currentMode === "live" ? "sandbox" : "live";
    try {
      const response = await fetch("/api/admin/mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: newMode }),
      });

      const data = await response.json();
      if (response.ok) {
        setCurrentMode(newMode);
        setMessage(`✓ Switched to ${newMode.toUpperCase()}`);
        setTimeout(() => setMessage(""), 3000);
      } else {
        setMessage(`✗ ${data.error || "Failed to switch mode"}`);
        setTimeout(() => setMessage(""), 3000);
      }
    } catch (error) {
      setMessage("✗ Error switching mode");
      setTimeout(() => setMessage(""), 3000);
    }
  };

  if (!isAuthenticated) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f172a",
          color: "#e2e8f0",
          padding: 20,
        }}
      >
        <section
          style={{
            width: "100%",
            maxWidth: 400,
            background: "#111827",
            border: "1px solid #334155",
            borderRadius: 14,
            padding: 20,
            textAlign: "center",
          }}
        >
          <h1 style={{ margin: "0 0 20px", fontSize: 24 }}>Mode Management</h1>
          <p style={{ margin: "0 0 20px", color: "#cbd5e1", fontSize: 14 }}>
            Enter your 4-digit code to access mode settings.
          </p>

          <form onSubmit={handlePassSubmit}>
            <input
              type="text"
              inputMode="numeric"
              maxLength="4"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value.replace(/\D/g, ""))}
              placeholder="0000"
              style={{
                width: "100%",
                border: "1px solid #475569",
                borderRadius: 8,
                padding: "12px",
                background: "#0f172a",
                color: "#e2e8f0",
                fontSize: 20,
                textAlign: "center",
                letterSpacing: "0.2em",
                marginBottom: 16,
                boxSizing: "border-box",
              }}
              autoFocus
            />
            <button
              type="submit"
              style={{
                width: "100%",
                border: "none",
                borderRadius: 8,
                background: "#2563eb",
                color: "#fff",
                padding: "12px 16px",
                fontWeight: 700,
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              Unlock
            </button>
          </form>

          {message && (
            <p
              style={{
                margin: "12px 0 0",
                color: message.includes("✓") ? "#86efac" : "#fca5a5",
                fontSize: 13,
              }}
            >
              {message}
            </p>
          )}
        </section>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
        color: "#e2e8f0",
        padding: 20,
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 560,
          background: "#111827",
          border: "1px solid #334155",
          borderRadius: 14,
          padding: 28,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 24 }}>PayPal Mode Management</h1>
          <button
            onClick={() => {
              localStorage.removeItem("modeAdminAuth");
              setIsAuthenticated(false);
            }}
            style={{
              border: "none",
              borderRadius: 6,
              background: "#475569",
              color: "#fff",
              padding: "8px 12px",
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            Log Out
          </button>
        </div>

        <div
          style={{
            background: "#0f172a",
            border: "1px solid #334155",
            borderRadius: 10,
            padding: 18,
            marginBottom: 20,
          }}
        >
          <p style={{ margin: "0 0 10px", color: "#94a3b8", fontSize: 13 }}>
            Current Mode
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: "50%",
                background: currentMode === "sandbox" ? "#3b82f6" : "#10b981",
              }}
            />
            <span
              style={{
                fontSize: 18,
                fontWeight: 800,
                color: currentMode === "sandbox" ? "#3b82f6" : "#10b981",
              }}
            >
              {currentMode.toUpperCase()}
            </span>
          </div>
          {modeFile && (
            <p style={{ margin: "8px 0 0", color: "#64748b", fontSize: 12 }}>
              Env: {modeFile}
            </p>
          )}
        </div>

        <button
          onClick={handleModeToggle}
          style={{
            width: "100%",
            border: "none",
            borderRadius: 8,
            background: currentMode === "sandbox" ? "#10b981" : "#3b82f6",
            color: "#fff",
            padding: "14px 16px",
            fontWeight: 800,
            cursor: "pointer",
            fontSize: 16,
            marginBottom: 20,
          }}
        >
          Switch to {currentMode === "sandbox" ? "LIVE" : "SANDBOX"}
        </button>

        {message && (
          <div
            style={{
              background: message.includes("✓") ? "#064e3b" : "#7f1d1d",
              border: `1px solid ${message.includes("✓") ? "#10b981" : "#f87171"}`,
              borderRadius: 8,
              padding: 12,
              marginBottom: 20,
              color: message.includes("✓") ? "#86efac" : "#fca5a5",
              textAlign: "center",
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            {message}
          </div>
        )}

        <div
          style={{
            background: "#1e293b",
            border: "1px solid #334155",
            borderRadius: 10,
            padding: 16,
            fontSize: 13,
            color: "#cbd5e1",
            lineHeight: 1.6,
          }}
        >
          <h3 style={{ margin: "0 0 10px", color: "#e2e8f0", fontSize: 14 }}>
            ℹ️ Mode Guide
          </h3>
          <p style={{ margin: "0 0 10px" }}>
            <strong>SANDBOX:</strong> Test mode using fake PayPal credentials. No real money.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>LIVE:</strong> Real PayPal processing with actual payments.
          </p>
          <p style={{ margin: 0, color: "#94a3b8", fontSize: 12 }}>
            After switching, hard-refresh browser (Ctrl+F5) to load new credentials.
          </p>
        </div>
      </section>
    </main>
  );
}
