import React from "react";

export default function Testimonial({ author, text, rating = 5, date }) {
  return (
    <div style={{ border: "1px solid #eee", padding: 12, borderRadius: 8, background: "#fff", boxShadow: "0 1px 4px rgba(0,0,0,0.03)" }}>
      <div style={{ fontSize: 14, color: "#333", marginBottom: 8 }}>&ldquo;{text}&rdquo;</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "#555" }}>
        <div style={{ fontWeight: 600 }}>{author}</div>
        <div style={{ color: "#1976d2" }}>{Array.from({ length: rating }).map((_, i) => "★")} </div>
      </div>
      {date && <div style={{ fontSize: 12, color: "#888", marginTop: 6 }}>{date}</div>}
    </div>
  );
}
