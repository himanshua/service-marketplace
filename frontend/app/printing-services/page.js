import { HomeRow } from "../components/HomeRow";
import PrintingAdvanceSelector from "./PrintingAdvanceSelector";

const SITE_URL = "https://others.aheadterra.com/printing-services";
const WHATSAPP_URL = "https://wa.me/919336254564";

export const metadata = {
  metadataBase: new URL("https://others.aheadterra.com"),
  title: "Printing and Plotting in Lucknow, Kanpur and Nearby Areas | Terra Enterprises",
  description:
    "Local printing and plotting services by Terra Enterprises for Lucknow, Kanpur, Unnao, Barabanki and nearby areas: flex banner printing, eco solvent printing, vinyl printing, radium signage, CAD plotting, and custom branding.",
  keywords: [
    "printing services",
    "plotting services",
    "printing shop in lucknow",
    "printing shop in kanpur",
    "print and plot near me",
    "flex printing lucknow",
    "flex printing kanpur",
    "eco solvent printing lucknow",
    "vinyl printing lucknow",
    "radium signage lucknow",
    "CAD plotting lucknow",
    "sunboard print lucknow",
    "printing in unnao",
    "printing in barabanki",
    "radium printing",
    "radium signage",
    "flex printing",
    "eco solvent printing",
    "vinyl printing",
    "custom branding",
    "printing and plotting in Lucknow",
    "Terra Enterprises",
    "Himanshu Tiwari",
    "AheadTerra services",
  ],
  authors: [{ name: "Himanshu Tiwari" }],
  creator: "Himanshu Tiwari",
  publisher: "Terra Enterprises",
  category: "Printing and Plotting Services",
  alternates: {
    canonical: "/printing-services",
  },
  openGraph: {
    title: "Printing and Plotting in Lucknow, Kanpur and Nearby Areas | Terra Enterprises",
    description:
      "Get complete local printing and plotting support for signage, branding, and custom marketing material across Lucknow, Kanpur and nearby cities.",
    url: SITE_URL,
    siteName: "AheadTerra",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://others.aheadterra.com/images/Terra2.png",
        width: 1200,
        height: 630,
        alt: "Printing and plotting services by Terra Enterprises",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Printing and Plotting in Lucknow and Kanpur | Terra Enterprises",
    description:
      "Flex, eco solvent, vinyl, radium signage, and plotting services for Lucknow, Kanpur and nearby areas.",
    images: ["https://others.aheadterra.com/images/Terra2.png"],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const SERVICE_LIST = [
  {
    title: "Large Format Plotting",
    points: [
      "CAD and architectural plotting",
      "Blueprint plotting with clear line quality",
      "A0, A1, A2 and custom sheet support",
    ],
  },
  {
    title: "Radium and Reflective Signage",
    points: [
      "Reflective radium stickers for visibility",
      "Safety and directional reflective signage",
      "Custom size radium labels and symbols",
    ],
  },
  {
    title: "Flex Banner Printing",
    points: [
      "Outdoor and indoor promotional banners",
      "Shop opening, event, and campaign flex",
      "Finishing options with eyelets and hemming",
    ],
  },
  {
    title: "Eco Solvent Printing",
    points: [
      "Durable eco solvent print for branding",
      "High color consistency for premium visuals",
      "Good weather resistance for outdoor use",
    ],
  },
  {
    title: "Vinyl Printing and Cutting",
    points: [
      "Self-adhesive vinyl for glass and wall branding",
      "One-way vision and display vinyl options",
      "Custom die-cut lettering and logos",
    ],
  },
  {
    title: "Custom Printing Packages",
    points: [
      "Combo packages for business launch branding",
      "Design plus print plus installation planning",
      "Custom quantity and size based quotations",
    ],
  },
  {
    title: "Corporate and Retail Branding",
    points: [
      "In-store branding kits for retail outlets",
      "Office branding panels and directional signs",
      "Campaign-based branding execution support",
    ],
  },
];

const FAQ_ITEMS = [
  {
    q: "What printing services do you provide?",
    a: "We provide plotting, flex printing, eco solvent printing, vinyl printing, and custom branding print solutions.",
  },
  {
    q: "Can I get custom sizes and bulk order pricing?",
    a: "Yes. We provide custom size production and volume-based quotations for business and event requirements.",
  },
  {
    q: "Do you support urgent orders?",
    a: "Yes, urgent orders are available based on production queue and material availability. Contact us on WhatsApp for a quick timeline.",
  },
  {
    q: "How do I place an order?",
    a: "Share your size, quantity, and artwork details by WhatsApp or email. We confirm quote, timeline, and delivery process.",
  },
];

export default function PrintingServicesPage() {
  return (
    <main className="home-main at-landing-shell" style={{ margin: "16px auto", padding: "0 8px" }}>
      <section className="at-landing-banner" style={{ marginBottom: 14 }}>
        <p className="at-landing-banner-kicker">AheadTerra Landing</p>
        <h1 className="at-landing-banner-title">Printing and Plotting Services</h1>
        <p className="at-landing-banner-text">
          Complete print and plot support for Lucknow, Kanpur and nearby areas: flex, eco solvent, vinyl, radium, sunboard and custom branding jobs under Terra Enterprises.
        </p>
        <div className="at-landing-banner-actions">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-primary">
            Start Now
          </a>
          <a href="/services" className="at-cta-btn at-cta-secondary">
            Explore More
          </a>
        </div>
      </section>

      <div className="home-container" style={{ flexDirection: "column", padding: 0, maxWidth: "100%" }}>
        <HomeRow
          id="printing-services-menu"
          label="Services Menu"
          imgSrc="/images/Terra2.png"
          imgAlt="Terra Enterprises services overview"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Printing Services Navigation</h2>
          <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.6 }}>
            Jump directly to any section: services list, custom workflow, contact details, and FAQ.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a href="#printing-services-list" className="at-chip-link">Printing Services</a>
            <a href="#local-print-shop" className="at-chip-link">Local Shop and Coverage</a>
            <a href="#custom-branding-flow" className="at-chip-link">Custom Branding Flow</a>
            <a href="#contact-terra-print" className="at-chip-link">Contact and Address</a>
            <a href="#printing-faq" className="at-chip-link">FAQ</a>
          </div>
        </HomeRow>

        <HomeRow
          id="local-print-shop"
          label="Local Print Shop"
          imgSrc="/images/shop.jpeg"
          imgAlt="Terra Enterprises printing shop setup for local printing and plotting orders"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Printing Shop Setup for Lucknow, Kanpur and Nearby Orders</h2>
          <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.6 }}>
            We have an active shop setup for regular print and plot production. Businesses, contractors, architects, and local stores can place orders for
            daily printing, urgent branding material, and scheduled bulk jobs.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            <article style={{ border: "1px solid #d9e2ec", borderRadius: 12, padding: 10, background: "#f8fbff" }}>
              <h3 style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>Primary service areas</h3>
              <p style={{ margin: 0, color: "#1f2a44", lineHeight: 1.55 }}>
                Lucknow, Kanpur, Unnao, Barabanki, Sitapur and nearby belts.
              </p>
            </article>
            <article style={{ border: "1px solid #d9e2ec", borderRadius: 12, padding: 10, background: "#f8fbff" }}>
              <h3 style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>Best for</h3>
              <p style={{ margin: 0, color: "#1f2a44", lineHeight: 1.55 }}>
                Shop boards, flex banners, eco vinyl on sunboard, event branding, CAD plotting, and fast replacement prints.
              </p>
            </article>
            <article style={{ border: "1px solid #d9e2ec", borderRadius: 12, padding: 10, background: "#f8fbff" }}>
              <h3 style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>Order process</h3>
              <p style={{ margin: 0, color: "#1f2a44", lineHeight: 1.55 }}>
                Share size, quantity, file, and city on WhatsApp to get quote, timeline, and dispatch details.
              </p>
            </article>
          </div>
        </HomeRow>

        <HomeRow
          id="printing-services-list"
          label="Printing and Plotting"
          imgSrc="/images/sunboard.jpeg"
          imgAlt="Eco vinyl print on sun board sample for signage and branding"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Complete Printing and Plotting Solutions</h2>
          <p style={{ margin: "0 0 12px", color: "#1f2a44", lineHeight: 1.6 }}>
            We handle day-to-day commercial print work and custom branding requirements for businesses, events, and retail stores.
            If you need quality output with practical turnaround and clear communication, this page covers our full service stack.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
            {SERVICE_LIST.map((service) => (
              <article
                key={service.title}
                style={{
                  border: "1px solid #d9e2ec",
                  borderRadius: 12,
                  padding: 10,
                  background: "#f8fbff",
                }}
              >
                <h3 style={{ margin: "0 0 8px", color: "#0d366e", fontSize: 18 }}>{service.title}</h3>
                <ul style={{ margin: 0, paddingLeft: 18, color: "#1f2a44", lineHeight: 1.6 }}>
                  {service.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="custom-branding-flow"
          label="Custom Workflow"
          imgSrc="/images/Himanshu-Tiwari1.jpg"
          imgAlt="Custom printing order workflow"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>How Custom Printing Orders Work</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            {[
              "Share your requirement: size, quantity, material, and use case.",
              "Receive quote options based on print type and finishing.",
              "Approve artwork and print-ready file setup.",
              "Production starts with quality checks before dispatch.",
            ].map((step, index) => (
              <p key={step} style={{ margin: 0, color: "#1f2a44", lineHeight: 1.6 }}>
                <strong>{index + 1}.</strong> {step}
              </p>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="contact-terra-print"
          label="Contact Terra Enterprises"
          imgSrc="/images/Terra2.png"
          imgAlt="Terra Enterprises contact and address"
          imgStyle={{ objectFit: "contain" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 8px", color: "#7c2d12" }}>Contact and Address</h2>
          <p style={{ margin: "0 0 8px", color: "#1f2a44", lineHeight: 1.6 }}>
            Business Name: <strong>Terra Enterprises</strong>
            <br />
            Contact Person: <strong>Himanshu Tiwari</strong>
            <br />
            Phone: <a href="tel:+919336254564">+91 9336254564</a>
            <br />
            Email: <a href="mailto:himanshu@aheadterra.com">himanshu@aheadterra.com</a>
            <br />
            Address: <strong>Lucknow, Uttar Pradesh, India</strong>
            <br />
            GSTIN: <strong>09AIIPT4568L2ZC</strong>
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-whatsapp">
              Chat on WhatsApp
            </a>
          </div>
          <div style={{ marginTop: 10 }}>
            <PrintingAdvanceSelector />
          </div>
        </HomeRow>

        <HomeRow
          id="printing-faq"
          label="FAQ"
          imgSrc="/images/wiki/career-office-workspace-flickr.jpg"
          imgAlt="Printing services frequently asked questions"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Printing Services FAQ</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {FAQ_ITEMS.map((item) => (
              <article key={item.q} style={{ border: "1px solid #e3ebf7", borderRadius: 10, padding: 10, background: "#f8fbff" }}>
                <h3 style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>{item.q}</h3>
                <p style={{ margin: 0, color: "#1f2a44", lineHeight: 1.6 }}>{item.a}</p>
              </article>
            ))}
          </div>
        </HomeRow>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": `${SITE_URL}#webpage`,
                url: SITE_URL,
                name: "Printing, Plotting, Flex, Eco Solvent and Vinyl Services | Terra Enterprises",
                description:
                  "Professional printing and plotting services including flex, eco solvent, vinyl, and custom branding support.",
              },
              {
                "@type": "ProfessionalService",
                "@id": `${SITE_URL}#service`,
                name: "Terra Enterprises Printing and Plotting Services",
                url: SITE_URL,
                areaServed: [
                  { "@type": "City", name: "Lucknow" },
                  { "@type": "City", name: "Kanpur" },
                  { "@type": "City", name: "Unnao" },
                  { "@type": "City", name: "Barabanki" },
                  { "@type": "State", name: "Uttar Pradesh" },
                ],
                serviceType: [
                  "Printing Services",
                  "Plotting Services",
                  "Flex Printing",
                  "Radium and Reflective Signage",
                  "Eco Solvent Printing",
                  "Vinyl Printing",
                  "Sunboard Printing",
                  "Custom Branding",
                ],
                telephone: "+91-9336254564",
                email: "himanshu@aheadterra.com",
                address: {
                  "@type": "PostalAddress",
                  addressLocality: "Lucknow",
                  addressRegion: "Uttar Pradesh",
                  addressCountry: "IN",
                },
                provider: {
                  "@type": "Organization",
                  name: "Terra Enterprises",
                },
              },
              {
                "@type": "FAQPage",
                mainEntity: FAQ_ITEMS.map((item) => ({
                  "@type": "Question",
                  name: item.q,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: item.a,
                  },
                })),
              },
            ],
          }),
        }}
      />
    </main>
  );
}
