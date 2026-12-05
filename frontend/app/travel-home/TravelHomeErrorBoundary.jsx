"use client";

import { Component } from "react";

function firstTwoStackLines(error) {
  try {
    const stack = String(error?.stack || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    return stack.slice(0, 2).join("\n");
  } catch (_error) {
    return "";
  }
}

export default class TravelHomeErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    try {
      console.error(
        "Travel Home component error:",
        error,
        info?.componentStack || ""
      );
    } catch (_loggingError) {
      // Error reporting must never throw in restricted browser sandboxes.
    }
  }

  render() {
    if (this.state.hasError) {
      const error = this.state.error;
      const errorName = String(error?.name || "ClientError");
      const errorMessage = String(
        error?.message || "A client-side exception occurred."
      );
      const stackPreview = firstTwoStackLines(error);

      return (
        <div
          role="alert"
          style={{
            margin: "12px 0",
            padding: "14px 16px",
            border: "1px solid #fecaca",
            borderRadius: 12,
            background: "#fff7f7",
            color: "#7f1d1d",
            textAlign: "left",
            overflowWrap: "anywhere",
          }}
        >
          <strong>
            Travel planning is temporarily unavailable in this section.
          </strong>
          <div style={{ marginTop: 8, fontSize: 12, lineHeight: 1.55 }}>
            <div>
              <strong>{errorName}</strong>
            </div>
            <div>{errorMessage}</div>
            {stackPreview ? (
              <pre
                style={{
                  margin: "8px 0 0",
                  whiteSpace: "pre-wrap",
                  fontSize: 11,
                  lineHeight: 1.45,
                }}
              >
                {stackPreview}
              </pre>
            ) : null}
          </div>
          <a
            href="https://wa.me/919336254564"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-block",
              marginTop: 10,
              color: "#166534",
              fontWeight: 900,
            }}
          >
            Continue booking on WhatsApp
          </a>
        </div>
      );
    }

    return this.props.children;
  }
}
