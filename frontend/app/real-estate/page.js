const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Real Estate Website Demo | Terra Enterprises",
  description:
    "Get a real estate website demo for your property business with WhatsApp lead flow by Terra Enterprises.",
  alternates: {
    canonical: "/real-estate",
  },
  openGraph: {
    title: "Real Estate Website Demo | Terra Enterprises",
    description: "Property website design with WhatsApp lead capture for real estate businesses.",
    url: `${SITE_URL}/real-estate`,
    siteName: "AheadTerra",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/realestate1.JPG`,
        width: 1200,
        height: 630,
        alt: "Real estate website design demo by Terra Enterprises",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Real Estate Website Demo | Terra Enterprises",
    description: "Get a property website with WhatsApp lead flow and fast launch support.",
    images: [`${SITE_URL}/images/realestate1.JPG`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RealEstatePage() {
  return (
    <main className="home-main" style={{ maxWidth: 740, margin: "28px auto", padding: "0 14px" }}>
      <section
        style={{
          background: "#fff",
          border: "1px solid #cbd6e2",
          borderRadius: 14,
          padding: 18,
          boxShadow: "0 4px 10px rgba(0,0,0,0.08)",
          textAlign: "center",
        }}
      >
        <img
          src="/images/realestate1.JPG"
          alt="Real estate website demo"
          style={{ width: "100%", borderRadius: 10, display: "block" }}
        />

        <h1 style={{ margin: "18px 0 8px", color: "#27304a" }}>Terra Enterprises</h1>
        <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
          <strong>Himanshu Tiwari</strong> (B.Tech/M.Tech)
          <br />
          Full Stack Developer | 15+ Years Experience
        </p>

        <p style={{ color: "#2a3558", lineHeight: 1.7, marginTop: 0 }}>
          Launch a website like this for your property business and start capturing qualified buyer and seller leads
          directly on WhatsApp.
        </p>

        <p style={{ color: "#2a3558", lineHeight: 1.7, marginTop: 0 }}>
          Ideal for builders, brokers, and rental consultants who want clean listings, quick inquiry flow, and strong
          local-brand trust.
        </p>

        <a
          href="https://wa.me/919336254564"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-block",
            padding: "12px 24px",
            background: "#25D366",
            color: "#fff",
            textDecoration: "none",
            borderRadius: 8,
            fontWeight: 700,
            marginTop: 8,
          }}
        >
          Chat on WhatsApp Now
        </a>

        <p style={{ margin: "16px 0 0" }}>
          <a
            href="/pay/upi"
            style={{ color: "#1976d2", textDecoration: "none", fontWeight: 600 }}
          >
            Pay ₹1,001 Advance
          </a>
        </p>

        <p style={{ margin: "14px 0 0", fontSize: 12, color: "#6c778f" }}>
          GSTIN: 09AIIPT4568L2ZC | aheadterra.com
        </p>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Real Estate Website Demo | Terra Enterprises",
            url: "https://aheadterra.com/real-estate",
            image: "https://aheadterra.com/images/realestate1.JPG",
            description:
              "Real estate website demo by Terra Enterprises with WhatsApp lead capture and advance booking option.",
          }),
        }}
      />
    </main>
  );
}
