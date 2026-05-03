"use client";

import { useMemo, useState } from "react";

export default function BuildWithUsSection({ whatsappBaseUrl, contactEmail, contactPhone }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [inquiryType, setInquiryType] = useState("Build Similar Site");
  const [message, setMessage] = useState("");

  const pathways = [
    {
      title: "Build Similar Site",
      desc: "Need a conversion-focused service marketplace like this? We can build and launch it with your brand, workflows, and business goals.",
      waText: "Hi, I want to build a similar conversion-focused website. Please share process, timeline, and pricing. Source: home_build_with_us",
    },
    {
      title: "Partner With Us",
      desc: "For agencies, growth partners, referral alliances, and strategic collaborations.",
      waText: "Hi, I want to discuss a partnership opportunity with AheadTerra. Source: home_partner_with_us",
    },
    {
      title: "Invest With Us",
      desc: "Interested in discussing growth, product expansion, and strategic investment opportunities.",
      waText: "Hi, I am interested in discussing investment and growth opportunities. Source: home_invest_with_us",
    },
    {
      title: "Work With Us",
      desc: "Open to talent, consultants, and specialists in product, design, marketing, and operations.",
      waText: "Hi, I want to explore working with AheadTerra. Source: home_work_with_us",
    },
    {
      title: "Advertise Your Business Here",
      desc: "Want to promote your business to our audience? Let's discuss sponsored placements and promotional collaborations.",
      waText: "Hi, I want to advertise my business on AheadTerra. Please share ad and promotion options. Source: home_advertise_business_here",
    },
  ];

  const encodedInquiry = useMemo(() => {
    const safeName = name.trim() || "Not shared";
    const safeEmail = email.trim() || "Not shared";
    const safeMessage = message.trim() || "Please contact me with next steps.";
    const text = [
      "Hi AheadTerra team,",
      `Inquiry Type: ${inquiryType}`,
      `Name: ${safeName}`,
      `Email: ${safeEmail}`,
      `Message: ${safeMessage}`,
      "Source: home_business_contact_form",
    ].join("\n");
    return encodeURIComponent(text);
  }, [name, email, inquiryType, message]);

  const whatsappFormHref = `${whatsappBaseUrl}?text=${encodedInquiry}`;
  const mailtoHref = `mailto:${contactEmail}?subject=${encodeURIComponent(`AheadTerra Inquiry: ${inquiryType}`)}&body=${encodedInquiry}`;

  return (
    <section
      id="build-with-us"
      style={{
        margin: "0 0 18px",
        padding: "14px",
        borderRadius: 14,
        background:
          "linear-gradient(140deg, #ffffff 0%, #ecfeff 58%, #eef5ff 100%), repeating-linear-gradient(135deg, rgba(148, 163, 184, 0.08) 0, rgba(148, 163, 184, 0.08) 1px, transparent 1px, transparent 12px)",
        border: "1px solid #bfdbfe",
        boxShadow: "0 16px 34px rgba(2, 132, 199, 0.12)",
      }}
    >
      <h2 style={{ margin: "0 0 6px", color: "#0f172a", fontSize: 21 }}>Build, Partner, Invest, Work, or Promote Your Business Here</h2>
      <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.6 }}>
        If you want a website like this for your business, or want to connect for partnership, investment, hiring, or promotion opportunities, choose a pathway below and contact us directly.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8, marginBottom: 10 }}>
        {pathways.map((item) => (
          <article
            key={item.title}
            style={{
              border: "1px solid #bfdbfe",
              borderRadius: 10,
              padding: "10px",
              background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
              boxShadow: "0 6px 16px rgba(15, 23, 42, 0.07)",
            }}
          >
            <p style={{ margin: "0 0 4px", color: "#1e3a8a", fontWeight: 800, fontSize: 14 }}>{item.title}</p>
            <p style={{ margin: "0 0 8px", color: "#475569", fontSize: 13, lineHeight: 1.5 }}>{item.desc}</p>
            <a
              href={`${whatsappBaseUrl}?text=${encodeURIComponent(item.waText)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                textDecoration: "none",
                display: "inline-block",
                background: "#0f766e",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 12,
                padding: "7px 9px",
                borderRadius: 8,
              }}
            >
              Discuss on WhatsApp
            </a>
          </article>
        ))}
      </div>

      <div
        style={{
          border: "1px solid #cbd5e1",
          borderRadius: 10,
          padding: "10px",
          background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
          boxShadow: "0 8px 20px rgba(15, 23, 42, 0.06)",
        }}
      >
        <p style={{ margin: "0 0 8px", color: "#0f172a", fontWeight: 800, fontSize: 15 }}>Quick Contact Form</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8 }}>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "8px 10px", fontSize: 13 }}
          />
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Your email"
            type="email"
            style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "8px 10px", fontSize: 13 }}
          />
          <select
            value={inquiryType}
            onChange={(event) => setInquiryType(event.target.value)}
            style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "8px 10px", fontSize: 13 }}
          >
            {pathways.map((item) => (
              <option key={item.title} value={item.title}>
                {item.title}
              </option>
            ))}
          </select>
          <input
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Short note about your requirement"
            style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "8px 10px", fontSize: 13 }}
          />
        </div>

        <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <a
            href={whatsappFormHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              textDecoration: "none",
              background: "#1d4ed8",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              padding: "8px 11px",
              borderRadius: 9,
            }}
          >
            Send on WhatsApp
          </a>
          <a
            href={mailtoHref}
            style={{
              textDecoration: "none",
              background: "#0f172a",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              padding: "8px 11px",
              borderRadius: 9,
            }}
          >
            Send by Email
          </a>
          <a href={`mailto:${contactEmail}`} style={{ color: "#1e3a8a", fontWeight: 700, fontSize: 13 }}>
            {contactEmail}
          </a>
          <a href={`tel:${contactPhone.replace(/\s+/g, "")}`} style={{ color: "#0f766e", fontWeight: 700, fontSize: 13 }}>
            {contactPhone}
          </a>
        </div>
      </div>
    </section>
  );
}
