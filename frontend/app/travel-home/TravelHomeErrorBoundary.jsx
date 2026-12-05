"use client";

import { Component } from "react";

export default class TravelHomeErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Travel Home component error:", error);
  }

  render() {
    if (this.state.hasError) {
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
          }}
        >
          <strong>We could not display this live planning section.</strong>
          <p style={{ margin: "6px 0 0", lineHeight: 1.6 }}>
            Please use WhatsApp to share your destination and travel date. This error does not affect booking or navigation.
          </p>
          <a
            href="https://wa.me/919336254564?text=Hello%20Himanshu%2C%20please%20help%20me%20plan%20my%20India%20or%20Nepal%20trip."
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: "inline-block", marginTop: 10, color: "#166534", fontWeight: 900 }}
          >
            Contact Himanshu on WhatsApp
          </a>
        </div>
      );
    }

    return this.props.children;
  }
}
