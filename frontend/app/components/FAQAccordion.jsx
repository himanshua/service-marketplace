"use client";

import React from "react";

export default function FAQAccordion({ items = [], includeJsonLd = false }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.question,
      acceptedAnswer: { "@type": "Answer", text: it.answer },
    })),
  };

  return (
    <section className="faq-accordion" aria-label="FAQ">
      <h2 className="faq-title">Frequently asked questions</h2>
      <div className="faq-list">
        {items.map((it, idx) => (
          <details key={idx} className="faq-item">
            <summary className="faq-summary">{it.question}</summary>
            <div className="faq-answer">
              {typeof it.answer === "string" ? <p>{it.answer}</p> : it.answer}
            </div>
          </details>
        ))}
      </div>
      {includeJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
    </section>
  );
}
