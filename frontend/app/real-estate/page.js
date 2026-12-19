const SITE_URL = "https://realty.aheadterra.com";
import UniversalShareBar from "../components/UniversalShareBar";
import { shareItems } from "../share/data";
import { headers } from "next/headers";
import { resolvePageMetadata } from "../../lib/cmsSeo";
const PAYPAL_URL =
  process.env.NEXT_PUBLIC_PAYPAL_URL ||
  "https://www.paypal.com/paypalme/aheadterra";

const REAL_ESTATE_SHARE_KEYS = ["real-estate", "real-estate-2"];

const realEstateShareItems = REAL_ESTATE_SHARE_KEYS.reduce((acc, key) => {
  if (shareItems?.[key]) acc[key] = shareItems[key];
  return acc;
}, {});

const shareChoices = Object.keys(realEstateShareItems);

const REAL_ESTATE_METADATA = {
  metadataBase: new URL(SITE_URL),
  title: "Real Estate Website Demo | Terra Enterprises",
  description:
    "Get a real estate website demo for your property business with WhatsApp lead flow by Terra Enterprises.",
  keywords: [
    "real estate website development",
    "real estate lead generation website",
    "property website design India",
    "builder website developer",
    "broker website design",
    "real estate landing page",
    "WhatsApp lead website",
    "real estate SEO website",
    "Terra Enterprises",
    "Himanshu Tiwari",
    "AheadTerra",
    "full stack developer real estate",
    "buy sell rent property website",
    "real estate digital marketing website",
    "real estate web app development",
  ],
  authors: [{ name: "Himanshu Tiwari" }],
  creator: "Himanshu Tiwari",
  publisher: "Terra Enterprises",
  category: "Real Estate Website Development",
  applicationName: "AheadTerra",
  referrer: "origin-when-cross-origin",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Real Estate Website Demo | Terra Enterprises",
    description: "Property website design with WhatsApp lead capture for real estate businesses.",
    url: SITE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_IN",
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

export async function generateMetadata() {
  const requestHeaders = await headers();
  const pageKey = requestHeaders.get("x-aheadterra-original-path") === "/"
    ? "realty-home"
    : "real-estate";
  return resolvePageMetadata({
    siteKey: "realty",
    pageKey,
    fallback: REAL_ESTATE_METADATA,
  });
}

export default function RealEstatePage() {
  return (
    <main className="home-main realestate-page-fix at-landing-shell" style={{ margin: "18px auto", padding: "0 6px" }}>
      <section data-cms-section="hero" className="at-landing-banner">
        <p className="at-landing-banner-kicker">AheadTerra Landing</p>
        <h1 data-cms-field="title" data-cms-realty-home-key="hero-title" className="at-landing-banner-title">AheadTerra Real Estate Services</h1>
        <p data-cms-field="subtitle" data-cms-realty-home-key="hero-subtitle" className="at-landing-banner-text">
          Launch a high-conversion property website with WhatsApp-first lead flow, fast setup, and practical support.
        </p>
        <div className="at-landing-banner-actions">
          <a href="https://wa.me/919336254564" className="at-cta-btn at-cta-primary" data-cms-realty-home-key="hero-primary-label">Start Now</a>
          <a href="/pay/checkout" className="at-cta-btn at-cta-secondary" data-cms-realty-home-key="hero-secondary-label">Explore More</a>
        </div>
      </section>

      <div
        className="home-container"
        style={{
          flexDirection: "column",
          padding: 0,
          maxWidth: "100%",
          width: "100%",
          marginLeft: 0,
          marginRight: 0,
          boxSizing: "border-box",
        }}
      >
        <div className="home-row" style={{ borderBottom: "2px solid #bdbdbd", background: "#f3f4f6" }}>
          <div className="home-image-col realestate-image-col" style={{ justifyContent: "flex-start", background: "#fff" }}>
            <a
              href="/images/realestate1.JPG"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open full-size real estate demo image"
              className="realestate-image-link"
            >
              <img
                src="/images/realestate1.JPG"
                alt="Real estate website demo"
                width={1200}
                height={630}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className="home-hero-image"
                data-cms-realty-home-key="primary-image"
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", margin: 0 }}
              />
              <span className="realestate-image-badge" data-cms-realty-home-key="image-badge">Open full image ↗</span>
            </a>
          </div>

          <div className="home-content-col realestate-content-col">
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
              <div style={{ textAlign: "right" }}>
                <p data-cms-realty-home-key="share-label" style={{ margin: "0 0 6px 0", fontSize: 15, color: "#1f2a44" }}>
                  Share this real-estate website demo:
                </p>
                <UniversalShareBar
                  shareChoices={shareChoices}
                  shareImages={realEstateShareItems}
                  shareBaseUrl="https://aheadterra.com/share"
                />
              </div>
            </div>

            <h1 data-cms-realty-home-key="profile-title" style={{ margin: "2px 0 10px", color: "#27304a" }}>Terra Enterprises</h1>
            <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
              <strong>Himanshu Tiwari</strong> <span data-cms-realty-home-key="profile-credentials">(B.Tech/M.Tech)</span>
              <br />
              <span data-cms-realty-home-key="profile-role">Full Stack Developer | 15+ Years Experience</span>
            </p>

            <p data-cms-realty-home-key="profile-summary" style={{ color: "#2a3558", lineHeight: 1.7 }}>
              Get a website like this for your property business and start receiving hot leads on WhatsApp from day one.
            </p>

            <h3 data-cms-realty-home-key="features-title" style={{ marginBottom: 8 }}>What you get</h3>
            <ul style={{ marginTop: 0, lineHeight: 1.65, color: "#24324a" }}>
              <li data-cms-realty-home-key="feature-showcase">Professional property showcase pages for buy/sell/rent</li>
              <li data-cms-realty-home-key="feature-leads">Direct WhatsApp inquiry flow for instant response</li>
              <li data-cms-realty-home-key="feature-responsive">Fast, mobile-first design with local SEO-ready structure</li>
            </ul>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 10 }}>
              <a
                href="https://wa.me/919336254564"
                data-cms-realty-home-key="whatsapp-label"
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
                Chat on WhatsApp Now
              </a>

              <a
                href={PAYPAL_URL}
                data-cms-realty-home-key="paypal-label"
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
                Pay $11 Advance (PayPal)
              </a>

              <a
                href="/pay/checkout"
                data-cms-realty-home-key="checkout-label"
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
                Pay Advance by Card
              </a>
            </div>

            <p style={{ margin: "14px 0 0", fontSize: 12, color: "#6c778f" }}>
              GSTIN: 09AIIPT4568L2ZC | aheadterra.com
            </p>
          </div>
        </div>

        <div className="home-row" style={{ background: "#f3f4f6" }}>
          <div className="home-image-col realestate-image-col" style={{ justifyContent: "center", alignItems: "center", background: "#fff" }}>
            <img
              src="/images/Himanshu-Tiwari.png"
              alt="Himanshu Tiwari web development services"
              width={1200}
              height={630}
              loading="lazy"
              decoding="async"
              className="home-hero-image"
              data-cms-realty-home-key="profile-image"
              style={{ width: "100%", height: "auto", objectFit: "contain", display: "block", margin: 0 }}
            />
          </div>
          <div className="home-content-col realestate-content-col">
            <h2 data-cms-realty-home-key="audience-title" style={{ marginTop: 0 }}>Built for brokers, builders, and consultants</h2>
            <p data-cms-realty-home-key="audience-copy" style={{ color: "#24324a", lineHeight: 1.7 }}>
              Ideal for local agencies and independent real estate professionals who want a trusted digital presence,
              quick call-to-action, and better conversions without a heavy app setup.
            </p>
            <p data-cms-realty-home-key="launch-copy" style={{ color: "#24324a", lineHeight: 1.7 }}>
              To launch your project, share your brand name, city focus, and service type on WhatsApp. We can deploy
              quickly and support updates after launch.
            </p>
            <p style={{ marginBottom: 0 }}>
              <span data-cms-realty-home-key="email-prefix">Email: </span><a data-cms-realty-home-key="email-label" href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2" }}>himanshu@aheadterra.com</a>
            </p>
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
                url: SITE_URL,
                name: "Real Estate Website Demo | Terra Enterprises",
                description:
                  "Real estate website demo by Terra Enterprises with WhatsApp lead capture and advance booking option.",
                image: "/images/realestate1.JPG",
                inLanguage: "en-IN",
              },
              {
                "@type": "ProfessionalService",
                "@id": `${SITE_URL}#service`,
                name: "Terra Enterprises Real Estate Website Services",
                description:
                  "Real estate website development for brokers, builders, and consultants with WhatsApp lead capture.",
                url: SITE_URL,
                image: "/images/realestate1.JPG",
                areaServed: "India",
                serviceType: "Real Estate Website Development",
                email: "himanshu@aheadterra.com",
                telephone: "+91-9336254564",
              },
              {
                "@type": "Person",
                "@id": `${SITE_URL}#person`,
                name: "Himanshu Tiwari",
                jobTitle: "Full Stack Developer",
                worksFor: {
                  "@type": "Organization",
                  name: "Terra Enterprises",
                },
                url: SITE_URL,
                image: "/images/Himanshu-Tiwari.png",
              },
            ],
          }),
        }}
      />

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .realestate-page-fix .realestate-image-link {
          display: block;
          width: 100%;
          height: 100%;
          position: relative;
          overflow: hidden;
          text-decoration: none;
          outline: none;
        }

        .realestate-page-fix .realestate-image-link img {
          transition: transform 0.35s ease;
        }

        .realestate-page-fix .realestate-image-badge {
          position: absolute;
          right: 10px;
          bottom: 10px;
          background: rgba(17, 24, 39, 0.75);
          color: #fff;
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 999px;
          padding: 6px 11px;
          font-size: 12px;
          font-weight: 600;
          backdrop-filter: blur(4px);
          opacity: 0;
          transform: translateY(6px);
          transition: opacity 0.25s ease, transform 0.25s ease;
          pointer-events: none;
        }

        .realestate-page-fix .home-content-col {
          box-sizing: border-box;
          max-width: 100%;
          overflow-wrap: anywhere;
          word-break: break-word;
        }

        @media (min-width: 901px) {
          .realestate-page-fix .realestate-image-col {
            flex: 1 1 320px !important;
            min-width: 220px !important;
            max-width: 340px !important;
            width: auto !important;
          }

          .realestate-page-fix .realestate-content-col {
            flex: 2 1 0 !important;
            min-width: 0 !important;
          }
        }

        @media (min-width: 701px) {
          .realestate-page-fix .realestate-image-link:hover img,
          .realestate-page-fix .realestate-image-link:focus-visible img {
            transform: scale(1.03);
          }

          .realestate-page-fix .realestate-image-link:hover .realestate-image-badge,
          .realestate-page-fix .realestate-image-link:focus-visible .realestate-image-badge {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .realestate-page-fix .home-content-col h1,
        .realestate-page-fix .home-content-col h2,
        .realestate-page-fix .home-content-col h3,
        .realestate-page-fix .home-content-col p,
        .realestate-page-fix .home-content-col li,
        .realestate-page-fix .home-content-col a {
          overflow-wrap: anywhere;
          word-break: break-word;
          max-width: 100%;
        }

        @media (max-width: 700px) {
          .realestate-page-fix .home-main,
          .realestate-page-fix.home-main {
            padding-left: 0 !important;
            padding-right: 0 !important;
          }

          .realestate-page-fix .home-container {
            width: 100% !important;
            margin-left: 0 !important;
            margin-right: 0 !important;
          }

          .realestate-page-fix .home-content-col {
            padding: 18px 14px !important;
          }

          .realestate-page-fix .realestate-image-badge {
            display: none;
          }
        }
      `,
        }}
      />
    </main>
  );
}
