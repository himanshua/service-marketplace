"use client";

import React from "react";

export default function FAQAccordion({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section style={{ marginTop: 22, color: '#111827' }} aria-label="FAQ">
      <h2 style={{ fontSize: '1.15rem', margin: '10px 0' }}>Frequently asked questions</h2>
      <div style={{ display: 'grid', gap: 12 }}>
        {items.map((it, idx) => (
          <details key={idx} style={{ background: '#fff', padding: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{it.question}</summary>
            <div style={{ marginTop: 8, color: '#374151' }}>
              {typeof it.answer === 'string' ? <p style={{ margin: 0 }}>{it.answer}</p> : it.answer}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
