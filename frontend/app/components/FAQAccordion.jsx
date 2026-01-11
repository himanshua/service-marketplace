"use client";

import React from "react";

export default function FAQAccordion({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  "use client";

  import React from "react";

  export default function FAQAccordion({ items = [] }) {
    if (!Array.isArray(items) || items.length === 0) return null;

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
      </section>
    );
  }
