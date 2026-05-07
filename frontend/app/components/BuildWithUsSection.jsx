"use client";

import { useMemo, useState } from "react";
import { HomeRow } from "./HomeRow";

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

  const pathwayImageMap = {
    "Build Similar Site": "/images/Himanshu-Tiwari1.jpg",
    "Partner With Us": "/images/astrobhai.JPG",
    "Invest With Us": "/images/Terra2.png",
    "Work With Us": "/images/travel11.jpeg",
    "Advertise Your Business Here": "/images/tax1.JPG",
  };

  return (
    <section
      id="build-with-us"
      style={{
        margin: "0 0 18px",
        borderRadius: 14,
        border: "1px solid #bfdbfe",
        boxShadow: "0 16px 34px rgba(2, 132, 199, 0.12)",
        background: "#ffffff",
        overflow: "hidden",
      }}
    >
      <div style={{ padding: "12px 14px", borderBottom: "1px solid #e2e8f0", background: "#f0f9ff" }}>
        <h2 style={{ margin: "0 0 6px", color: "#0f172a", fontSize: 21 }}>Build, Partner, Invest, Work, or Promote Your Business Here</h2>
        <p style={{ margin: 0, color: "#334155", fontSize: 14, lineHeight: 1.6 }}>
          If you want a website like this for your business, or want to connect for partnership, investment, hiring, or promotion opportunities, choose a pathway below and contact us directly.
        </p>
      </div>

      {pathways.map((item) => (
        <HomeRow
          key={item.title}
          imgSrc={pathwayImageMap[item.title] || "/images/reading.jpg"}
          imgAlt={item.title}
          leftColWidth={240}
          imgStyle={{ height: 190, maxHeight: 190, objectFit: "cover", borderRadius: 10 }}
        >
          <p style={{ margin: "0 0 6px", color: "#1e3a8a", fontWeight: 800, fontSize: 20 }}>{item.title}</p>
          <p style={{ margin: "0 0 10px", color: "#475569", fontSize: 14, lineHeight: 1.65 }}>{item.desc}</p>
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
              fontSize: 13,
              padding: "8px 10px",
              borderRadius: 8,
            }}
          >
            Discuss on WhatsApp
          </a>
        </HomeRow>
      ))}

      <HomeRow
        imgSrc="/images/Ganesha1.JPG"
        imgAlt="Quick contact form"
        leftColWidth={240}
        imgStyle={{ height: 180, maxHeight: 180, objectFit: "cover", borderRadius: 10 }}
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
      </HomeRow>
    </section>
  );
}
