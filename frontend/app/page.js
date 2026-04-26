import ServiceDomainMenu from "./components/ServiceDomainMenu";

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: "AheadTerra | Services Gateway",
  description:
    "AheadTerra brand gateway. Choose your service: Astrology, Web Development, Real Estate, Tax Consultant, Travel, Security, and More Services.",
  alternates: {
    canonical: "/",
  },
  keywords: [
    "AheadTerra",
    "Himanshu Tiwari",
    "Terra Enterprises",
    "services gateway",
    "astrology",
    "web development",
    "real estate",
    "tax consultant",
    "travel",
    "security",
  ],
  openGraph: {
    title: "AheadTerra | Services Gateway",
    description: "Choose the right AheadTerra service via dedicated subdomains.",
    url: "https://aheadterra.com",
    siteName: "AheadTerra",
    type: "website",
    images: [
      {
        url: "/images/Himanshu-Tiwari.png",
        width: 1200,
        height: 630,
        alt: "AheadTerra service gateway",
      },
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "AheadTerra | Services Gateway",
    description: "Choose the right AheadTerra service via dedicated subdomains.",
    images: ["/images/Himanshu-Tiwari1.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  }
};

export default function Home() {
  const whatsappNumber = "919876543210";
  const buildWaLink = (text) =>
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;

  const offers = [
    {
      title: "15-Min Quick Reading",
      price: "Rs 299",
      detail: "Instant clarity for one urgent question.",
      cta: "Book Quick Reading",
      message:
        "Hi, I want to book the 15-Min Quick Reading (Rs 299). Please share next available slot.",
    },
    {
      title: "Career + Money Check",
      price: "Rs 799",
      detail: "Focused reading to unlock your next income move.",
      cta: "Book Career + Money",
      message:
        "Hi, I want to book the Career + Money Check (Rs 799). Please share details.",
    },
    {
      title: "Marriage Timing Reading",
      price: "Rs 999",
      detail: "Clear timeline insights with actionable guidance.",
      cta: "Book Marriage Timing",
      message:
        "Hi, I want to book the Marriage Timing Reading (Rs 999). Please share process.",
    },
  ];

  return (
    <main className="home-main" style={{ maxWidth: 980, margin: "28px auto", padding: "0 14px" }}>
      <h1 style={{ marginBottom: 8 }}>AheadTerra</h1>
      <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
        Welcome to AheadTerra, a brand gateway by Terra Enterprises. Choose your service domain below.
      </p>

      <section
        style={{
          margin: "20px 0 24px",
          padding: "16px",
          borderRadius: 14,
          background: "linear-gradient(135deg, #fff5e6 0%, #ffe8cc 100%)",
          border: "1px solid #ffd8a8",
        }}
      >
        <p
          style={{
            display: "inline-block",
            margin: 0,
            marginBottom: 10,
            background: "#b54708",
            color: "#fff",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 0.3,
            padding: "4px 8px",
            borderRadius: 999,
          }}
        >
          START HERE
        </p>
        <h2 style={{ margin: "0 0 8px", color: "#7c2d12", fontSize: 24 }}>Book a Paid Consultation Today</h2>
        <p style={{ margin: "0 0 14px", color: "#7c2d12", lineHeight: 1.6 }}>
          Low traffic still converts when the offer is clear. Pick one starter consultation and book instantly on
          WhatsApp.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
          }}
        >
          {offers.map((offer) => (
            <article
              key={offer.title}
              style={{
                background: "#fff",
                border: "1px solid #fed7aa",
                borderRadius: 12,
                padding: 12,
              }}
            >
              <h3 style={{ margin: "0 0 4px", color: "#7c2d12", fontSize: 17 }}>{offer.title}</h3>
              <p style={{ margin: "0 0 8px", color: "#9a3412", fontWeight: 700 }}>{offer.price}</p>
              <p style={{ margin: "0 0 12px", color: "#7c2d12", fontSize: 14 }}>{offer.detail}</p>
              <a
                href={buildWaLink(offer.message)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-block",
                  textDecoration: "none",
                  background: "#15803d",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 14,
                  padding: "10px 12px",
                  borderRadius: 9,
                }}
              >
                {offer.cta}
              </a>
            </article>
          ))}
        </div>

        <div
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: "1px dashed #fdba74",
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
            color: "#7c2d12",
            fontSize: 13,
          }}
        >
          <strong>Only 5 paid slots/day for focused readings.</strong>
          <span>Trusted by repeat clients for practical guidance and quick response.</span>
        </div>
      </section>

      <ServiceDomainMenu />

      <p style={{ marginTop: 18, color: "#4a6071", fontSize: 14 }}>
        GSTIN: 09AIIPT4568L2ZC • Contact: himanshu@aheadterra.com
      </p>
    </main>
  );
}
