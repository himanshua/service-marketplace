const SITE_URL = "https://tax.aheadterra.com";
const PAYPAL_URL =
  process.env.NEXT_PUBLIC_PAYPAL_URL ||
  "https://www.paypal.com/paypalme/aheadterra";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Tax Consultant Website Demo | Terra Enterprises",
  description:
    "Get a professional Tax Consultant website for ITR, GST, and Accounting services with WhatsApp lead flow. Ready in 2-3 days.",
  keywords: [
    "tax consultant website",
    "CA website development",
    "ITR GST accounting website",
    "tax website design India",
    "whatsapp lead generation website",
    "income tax return service website",
    "GST filing service website",
    "bookkeeping and accounting website",
    "chartered accountant digital presence",
    "local tax consultant SEO",
    "tax consultant lead generation",
    "professional services website India",
    "aheadterra tax consultant page",
    "Terra Enterprises",
    "Himanshu Tiwari",
  ],
  authors: [{ name: "Himanshu Tiwari" }],
  creator: "Himanshu Tiwari",
  publisher: "Terra Enterprises",
  category: "Tax Consultant Website Development",
  applicationName: "AheadTerra",
  referrer: "origin-when-cross-origin",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Tax Consultant Website Demo | Terra Enterprises",
    description:
      "Professional website for tax consultants with ITR, GST, accounting service pages and WhatsApp direct chat.",
    url: SITE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: `${SITE_URL}/images/tax1.JPG`,
        width: 1200,
        height: 630,
        alt: "Tax consultant website design sample",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tax Consultant Website Demo | Terra Enterprises",
    description: "All-inclusive tax consultant website at ₹10,000/year. Start with ₹1,001 advance.",
    images: [`${SITE_URL}/images/tax1.JPG`],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function TaxConsultantPage() {
  return (
    <main className="home-main tax-page-fix at-landing-shell" style={{ margin: "18px auto", padding: "0 6px" }}>
      <section data-cms-section="hero" className="at-landing-banner">
        <p className="at-landing-banner-kicker">AheadTerra Landing</p>
        <h1 data-cms-field="title" className="at-landing-banner-title">AheadTerra Tax Consultant Services</h1>
        <p data-cms-field="subtitle" className="at-landing-banner-text">
          Get a modern tax service website for ITR, GST, accounting, and direct WhatsApp lead capture.
        </p>
        <div className="at-landing-banner-actions">
          <a href="https://wa.me/919336254564" className="at-cta-btn at-cta-primary">Start Now</a>
          <a href="/pay/checkout" className="at-cta-btn at-cta-secondary">Explore More</a>
        </div>
      </section>

      <div className="home-container" style={{ flexDirection: "column", padding: 0, maxWidth: "100%" }}>
        <div className="home-row" style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
          <div className="home-image-col" style={{ justifyContent: "flex-start", background: "#fff" }}>
            <a
              href="/images/tax1.JPG"
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "block", width: "100%", height: "100%" }}
              aria-label="Open tax consultant design sample"
            >
              <img
                src="/images/tax1.JPG"
                alt="Tax consultant website design sample"
                width={1200}
                height={630}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className="home-hero-image"
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", margin: 0 }}
              />
            </a>
          </div>

          <div className="home-content-col">
            <h1 style={{ margin: "2px 0 10px", color: "#27304a" }}>Tax Consultant Website for Your Practice</h1>
            <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
              Hello! From <strong>Terra Enterprises</strong> (aheadterra.com | GSTIN: 09AIIPT4568L2ZC). I am
              <strong> Himanshu Tiwari</strong>, Full Stack Developer (B.Tech/M.Tech, IIT Mandi/Wiley Certified, 15 Yrs Exp).
            </p>

            <p style={{ color: "#2a3558", lineHeight: 1.7 }}>
              Stop losing clients to other agencies. Get your own professional Tax Consultant website where businesses can
              discover your ITR, GST, and Accounting services and chat with you directly on WhatsApp.
            </p>

            <ul style={{ marginTop: 0, lineHeight: 1.7, color: "#24324a" }}>
              <li>🚀 Total Price: ₹10,000/Year (All-Inclusive)</li>
              <li>⏳ Ready in: 2-3 Days</li>
              <li>🤝 Start for just ₹1,001 Advance</li>
              <li>📈 SEO-friendly pages to help rank on Google</li>
            </ul>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 8 }}>
              <a
                href="https://wa.me/919336254564"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-block",
                  padding: "11px 18px",
                  background: "#25D366",
                  color: "#fff",
                  textDecoration: "none",
                  borderRadius: 8,
                  fontWeight: 700,
                }}
              >
                💬 Chat on WhatsApp
              </a>
              <a
                href="tel:+919336254564"
                style={{
                  display: "inline-block",
                  padding: "11px 18px",
                  background: "#e8f1ff",
                  color: "#0f4aa2",
                  textDecoration: "none",
                  borderRadius: 8,
                  fontWeight: 700,
                  border: "1px solid #bfd5ff",
                }}
              >
                📞 Call +91 9336254564
              </a>
              <a
                href={PAYPAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-block",
                  padding: "11px 18px",
                  background: "#fff",
                  color: "#0d47a1",
                  textDecoration: "none",
                  borderRadius: 8,
                  fontWeight: 700,
                  border: "1px solid #b9cde4",
                }}
              >
                💳 Pay $11 Advance (PayPal)
              </a>
              <a
                href="/pay/checkout"
                style={{
                  display: "inline-block",
                  padding: "11px 18px",
                  background: "#fff7ed",
                  color: "#9a3412",
                  textDecoration: "none",
                  borderRadius: 8,
                  fontWeight: 700,
                  border: "1px solid #fdba74",
                }}
              >
                🔗 Pay Advance by Card
              </a>
            </div>
          </div>
        </div>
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
                name: "Tax Consultant Website Demo | Terra Enterprises",
                url: SITE_URL,
                image: "/images/tax1.JPG",
                description:
                  "Professional tax consultant website with ITR, GST, accounting services and WhatsApp lead capture.",
              },
              {
                "@type": "Offer",
                name: "Tax Consultant Website Package",
                priceCurrency: "INR",
                price: "10000",
                url: SITE_URL,
                description: "All-inclusive website package. Ready in 2-3 days. Start with ₹1,001 advance.",
                category: "Tax Consultant Web Development",
              },
              {
                "@type": "ProfessionalService",
                "@id": `${SITE_URL}#service`,
                name: "Terra Enterprises - Tax Consultant Website Development",
                url: SITE_URL,
                image: "/images/tax1.JPG",
                areaServed: "India",
                serviceType: "Tax Consultant Website Design and Development",
                provider: {
                  "@type": "Person",
                  name: "Himanshu Tiwari",
                },
                email: "himanshu@aheadterra.com",
                telephone: "+91-9336254564",
              },
            ],
          }),
        }}
      />

      <style
        dangerouslySetInnerHTML={{
          __html: `
            .tax-page-fix .home-container,
            .tax-page-fix.home-main {
              width: 100%;
              max-width: 100%;
              box-sizing: border-box;
            }

            .tax-page-fix .home-content-col {
              box-sizing: border-box;
              max-width: 100%;
              overflow-wrap: anywhere;
              word-break: break-word;
            }

            .tax-page-fix .home-content-col h1,
            .tax-page-fix .home-content-col h2,
            .tax-page-fix .home-content-col h3,
            .tax-page-fix .home-content-col p,
            .tax-page-fix .home-content-col li,
            .tax-page-fix .home-content-col a {
              max-width: 100%;
              overflow-wrap: anywhere;
              word-break: break-word;
            }

            @media (max-width: 700px) {
              .tax-page-fix,
              .tax-page-fix.home-main {
                padding-left: 0 !important;
                padding-right: 0 !important;
              }

              .tax-page-fix .home-container {
                width: 100% !important;
                margin-left: 0 !important;
                margin-right: 0 !important;
              }

              .tax-page-fix .home-content-col {
                padding: 18px 14px !important;
              }
            }
          `,
        }}
      />
    </main>
  );
}
