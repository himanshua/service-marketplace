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
        url: "https://aheadterra.com/images/Himanshu-Tiwari.png",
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
    images: ["https://aheadterra.com/images/Himanshu-Tiwari.png"],
  },
  robots: {
    index: true,
    follow: true,
  }
};

export default function Home() {
  return (
    <main className="home-main" style={{ maxWidth: 980, margin: "28px auto", padding: "0 14px" }}>
      <h1 style={{ marginBottom: 8 }}>AheadTerra</h1>
      <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
        Welcome to AheadTerra, a brand gateway by Terra Enterprises. Choose your service domain below.
      </p>

      <ServiceDomainMenu />

      <p style={{ marginTop: 18, color: "#4a6071", fontSize: 14 }}>
        GSTIN: 09AIIPT4568L2ZC • Contact: himanshu@aheadterra.com
      </p>
    </main>
  );
}
