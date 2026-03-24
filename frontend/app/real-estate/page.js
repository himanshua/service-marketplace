const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Real Estate | AheadTerra",
  description:
    "Real estate and property enquiries. Share your budget, location, and requirements to get options.",
  alternates: {
    canonical: "/real-estate",
  },
  openGraph: {
    title: "Real Estate | AheadTerra",
    description: "Real estate and property enquiries. Share your budget, location, and requirements to get options.",
    url: `${SITE_URL}/real-estate`,
    siteName: "AheadTerra",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RealEstatePage() {
  return (
    <main className="home-main" style={{ maxWidth: 980, margin: "28px auto", padding: "0 14px" }}>
      <h1 style={{ marginBottom: 8 }}>Real Estate & Property</h1>
      <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
        Share your preferred city/area, budget range, timeline, and property type (rent/buy). We will respond with next
        steps.
      </p>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Contact</h2>
        <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
          Email: <a href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2" }}>himanshu@aheadterra.com</a>
        </p>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Real Estate | AheadTerra",
            url: "https://aheadterra.com/real-estate",
          }),
        }}
      />
    </main>
  );
}
