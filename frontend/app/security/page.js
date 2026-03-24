const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Security Services | AheadTerra",
  description:
    "Security services enquiry page. Share your requirements and location to get a callback/quote.",
  alternates: {
    canonical: "/security",
  },
  openGraph: {
    title: "Security Services | AheadTerra",
    description: "Security services enquiry page. Share your requirements and location to get a callback/quote.",
    url: `${SITE_URL}/security`,
    siteName: "AheadTerra",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function SecurityPage() {
  return (
    <main className="home-main" style={{ maxWidth: 980, margin: "28px auto", padding: "0 14px" }}>
      <h1 style={{ marginBottom: 8 }}>Security Services</h1>
      <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
        For security-related requirements, share your details and we will respond with availability and next steps.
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
            name: "Security Services | AheadTerra",
            url: "https://aheadterra.com/security",
          }),
        }}
      />
    </main>
  );
}
