"use client";

import { useState } from "react";

const DEFAULT_WHATSAPP_BASE_URL = "https://wa.me/919336254564";
const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
const WHATSAPP_BASE_URL = ENV_WHATSAPP_BASE_URL.includes("9336254564")
  ? ENV_WHATSAPP_BASE_URL
  : DEFAULT_WHATSAPP_BASE_URL;
const toSourceTag = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const buildWaLink = (text, source) => {
  const message = source ? `${text} Source: ${source}` : text;
  return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(message)}`;
};

const SERVICE_DOMAINS = [
  {
    label: "Astrology & Tarot",
    href: "https://astro.aheadterra.com",
    ctaMessage: "Hi, I want to book an Astrology or Tarot paid consultation. Please share today slots.",
    children: [
      { label: "Astro Home", href: "https://astro.aheadterra.com/" },
      { label: "Astrobhai", href: "https://astro.aheadterra.com/astrobhai" },
      { label: "Himanshu Fiverr Seller Astrologer", href: "https://aheadterra.com/himanshu-fiverr-seller-astrologer" },
      { label: "Pick a Card Tarot", href: "https://astro.aheadterra.com/tarot" },
      { label: "Your 2026 Focus", href: "https://astro.aheadterra.com/planetpulse" },
      { label: "How to Order", href: "https://astro.aheadterra.com/how-to-order" },
      { label: "Live Chat Services", href: "https://astro.aheadterra.com/chat" },
      { label: "Nebula Horoscope", href: "https://astro.aheadterra.com/nebulahoroscope" },
    ],
  },
  {
    label: "Full Stack Web Development",
    href: "https://dev.aheadterra.com",
    ctaMessage: "Hi, I need a paid Web Development audit call for my project. Please share next slot.",
    children: [{ label: "Web Development", href: "https://dev.aheadterra.com/web-development" }],
  },
  {
    label: "Real Estate",
    href: "https://realty.aheadterra.com",
    ctaMessage: "Hi, I want paid consultation for Real Estate guidance. Please share process.",
    children: [
      { label: "Real Estate Solutions", href: "https://realty.aheadterra.com/real-estate" },
      { label: "Real Estate Canva Templates", href: "https://aheadterra.com/realtor-templates" },
    ],
  },
  {
    label: "Tax Consultant",
    href: "https://tax.aheadterra.com",
    ctaMessage: "Hi, I want to book a paid Tax Consultant call. Please share fees and available time.",
    children: [{ label: "Tax Consultant Website", href: "https://tax.aheadterra.com/tax-consultant" }],
  },
  {
    label: "Travel",
    href: "https://travel.aheadterra.com",
    ctaMessage: "Hi, I want to book a paid Travel planning consultation. Please guide me.",
    children: [
      { label: "Travel Home", href: "https://travel.aheadterra.com/?src=service_menu_travel_home" },
      { label: "Explore Destinations", href: "https://travel.aheadterra.com/destinations?src=service_menu_destinations" },
      { label: "Pan-India & Nepal Private Guide", href: "https://travel.aheadterra.com/?src=service_menu_private_guide#personal-travel-host" },
      { label: "AI Trip & Cost Planner", href: "https://travel.aheadterra.com/?src=service_menu_ai_planner#ai-trip-planner" },
      { label: "Travel Services", href: "https://travel.aheadterra.com/travel?src=service_menu_travel_services" },
      { label: "Complete Travel Guide", href: "https://travel.aheadterra.com/travel-guide?src=service_menu_travel_guide" },
      { label: "Taj Mahal & Agra from Lucknow", href: "https://travel.aheadterra.com/taj-mahal-agra-from-lucknow?src=service_menu_taj_agra" },
      { label: "Become a Travel Partner", href: "https://travel.aheadterra.com/travel-partner?src=service_menu_travel_partner" },
      { label: "Cab Booking", href: "https://travel.aheadterra.com/cab?src=service_menu_cab" },
      { label: "Property & Hotels", href: "https://travel.aheadterra.com/hotels?src=service_menu_hotels" },
      {
        label: "GoWithGuide: Lucknow Evening Food Crawl",
        href: "https://gowithguide.com/india/tour/lucknow-lucknow-evening-food-crawl-chowk-to-aminabad-22837",
      },
      {
        label: "GoWithGuide Profile",
        href: "https://gowithguide.com/supplier/97371",
      },
    ],
  },
  {
    label: "Security",
    href: "https://security.aheadterra.com",
    ctaMessage: "Hi, I need paid Security consultation. Please share the next available slot.",
    children: [
      { label: "Security Services", href: "https://security.aheadterra.com/security" },
      { label: "Standards", href: "https://security.aheadterra.com/standards" },
      { label: "Privacy Policy", href: "https://security.aheadterra.com/privacy" },
      { label: "Business & GST", href: "https://security.aheadterra.com/business-compliance" },
      { label: "Service Disclaimer", href: "https://security.aheadterra.com/service-disclaimer" },
      { label: "Refund Policy", href: "https://security.aheadterra.com/refund-policy" },
      { label: "Cancellation Policy", href: "https://security.aheadterra.com/cancellation-policy" },
      { label: "Terms & Conditions", href: "https://security.aheadterra.com/terms" },
    ],
  },
  {
    label: "More Services",
    href: "https://others.aheadterra.com",
    ctaMessage: "Hi, I want to discuss paid services from AheadTerra. Please share options.",
    children: [
      { label: "Tax Consultant Website", href: "https://tax.aheadterra.com/tax-consultant" },
      { label: "CCTV Camera Installation", href: "https://aheadterra.com/cctv-camera-installation" },
      { label: "Acrylic LED & ACP Products", href: "https://aheadterra.com/acrylic-led-acp" },
      { label: "Printing and Plotting", href: "https://others.aheadterra.com/printing-services" },
      { label: "Furniture and Carpentry", href: "https://others.aheadterra.com/furniture-services" },
      { label: "All Services", href: "https://others.aheadterra.com/services" },
      { label: "Share Pages", href: "https://aheadterra.com/share" },
      { label: "Card Payment", href: "https://aheadterra.com/pay/checkout" },
    ],
  },
];

export default function ServiceDomainMenu() {
  const [openKey, setOpenKey] = useState("");

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
        gap: 12,
        marginTop: 16,
      }}
    >
      {SERVICE_DOMAINS.map((item) => {
        const isOpen = openKey === item.label;
        return (
          <section
            key={item.label}
            style={{
              border: "1px solid #d9e2ec",
              borderRadius: 12,
              padding: "12px 14px",
              background: "#fff",
            }}
          >
            <button
              type="button"
              onClick={() => setOpenKey((current) => (current === item.label ? "" : item.label))}
              aria-expanded={isOpen}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                border: "none",
                background: "transparent",
                padding: 0,
                cursor: "pointer",
                color: "#0d366e",
                fontWeight: 800,
                fontSize: 16,
                textAlign: "left",
              }}
            >
              <a
                href={item.href}
                style={{ color: "#0d366e", textDecoration: "none", fontWeight: 800 }}
                onClick={(event) => event.stopPropagation()}
              >
                {item.label}
              </a>
              <span aria-hidden="true" style={{ fontSize: 14, color: "#4a6071" }}>{isOpen ? "▲" : "▼"}</span>
            </button>

            {isOpen ? (
              <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                {item.children.map((child) => (
                  <a
                    key={child.href}
                    href={child.href}
                    style={{
                      display: "block",
                      color: "#1f2a44",
                      textDecoration: "none",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #e4eaf1",
                      background: "#f8fafc",
                      fontWeight: 600,
                    }}
                  >
                    {child.label}
                  </a>
                ))}
                <a
                  href={buildWaLink(
                    item.ctaMessage || `Hi, I want to book a paid consultation for ${item.label}.`,
                    `service_menu_${toSourceTag(item.label)}_cta`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "block",
                    color: "#fff",
                    textDecoration: "none",
                    padding: "9px 10px",
                    borderRadius: 8,
                    border: "1px solid #0f9f57",
                    background: "#16a34a",
                    fontWeight: 700,
                    textAlign: "center",
                  }}
                >
                  Book on WhatsApp
                </a>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
