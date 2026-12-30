import "./globals.css";
import NavBar from "./components/NavBar";
import Footer from "./components/Footer";
import { Analytics } from "@vercel/analytics/react";
import ClientProvider from "./client-provider";
import SessionSyncProvider from "./SessionSyncProvider";
import VisitorWidget from "./components/VisitorWidget";
import ClientVisitLogger from "./ClientVisitLogger";
import Header from "../components/Header";
import Script from "next/script";
import ImageFallbackGuard from "./components/ImageFallbackGuard";
import RouteBackgroundLayer from "./components/RouteBackgroundLayer";
import UniversalInlineEditor from "./components/UniversalInlineEditor";
import CmsPageBindings from "./components/CmsPageBindings";
import CmsBlocksRenderer from "./components/CmsBlocksRenderer";

const DEFAULT_ORIGIN = "https://aheadterra.com";
const CANONICAL_ORIGIN = (() => {
  const raw = process.env.NEXT_PUBLIC_CANONICAL_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch (_error) {
    return DEFAULT_ORIGIN;
  }
})();
const SITE_NAME = "AheadTerra";

export const metadata = {
  metadataBase: new URL(CANONICAL_ORIGIN),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "AheadTerra services gateway for astrology, web development, real estate, tax consultant, travel, security, and related offerings.",
  keywords: [
    "AheadTerra",
    "astrobhai",
    "Himanshu Tiwari",
    "services gateway",
    "astrology",
    "web development",
    "real estate",
    "tax consultant",
    "travel",
    "security",
  ],
  alternates: {
    canonical: "/",
    languages: {
      "en-IN": "/",
      "en-US": "/",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    bing: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || undefined,
  },
  openGraph: {
    title: SITE_NAME,
    description:
      "AheadTerra services gateway for astrology, web development, real estate, tax consultant, travel, security, and related offerings.",
    url: CANONICAL_ORIGIN,
    siteName: SITE_NAME,
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/images/Himanshu-Tiwari1.jpg",
        secureUrl: `${CANONICAL_ORIGIN}/images/Himanshu-Tiwari1.jpg`,
        type: "image/jpeg",
        width: 1200,
        height: 630,
        alt: "AheadTerra services gateway",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description:
      "AheadTerra services gateway for astrology, web development, real estate, tax consultant, travel, security, and related offerings.",
    images: [
      {
        url: `${CANONICAL_ORIGIN}/images/Himanshu-Tiwari1.jpg`,
        alt: "AheadTerra services gateway",
      },
    ],
    creator: "@aheadterra",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon", sizes: "16x16" },
      { url: "/favicon.png", type: "image/png", sizes: "48x48" },
      { url: "/favicon.png", type: "image/png", sizes: "64x64" },
    ],
    shortcut: [
      { url: "/favicon.ico" },
    ],
    apple: [
      { url: "/favicon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({ children }) {
  const websiteId = `${CANONICAL_ORIGIN}/#website`;
  const orgId = `${CANONICAL_ORIGIN}/#organization`;
  const personId = `${CANONICAL_ORIGIN}/#himanshu-tiwari`;
  return (
    <html lang="en">
      <head>
        <meta name="p:domain_verify" content="519b0879b9796027bf01b71f2e99b27d" />
      </head>
      <body
        className="at-modern-site"
        style={{
          position: "relative",
          minHeight: "100vh",
          background: "transparent",
        }}
      >
        <RouteBackgroundLayer />
        <div className="at-site-shell" style={{ position: "relative", zIndex: 1 }}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": websiteId,
                  url: `${CANONICAL_ORIGIN}/`,
                  name: SITE_NAME,
                  inLanguage: "en-US",
                  potentialAction: {
                    "@type": "SearchAction",
                    target: {
                      "@type": "EntryPoint",
                      urlTemplate: `${CANONICAL_ORIGIN}/services?q={search_term_string}`,
                    },
                    "query-input": "required name=search_term_string",
                  },
                },
                {
                  "@type": "Organization",
                  "@id": orgId,
                  name: SITE_NAME,
                  url: `${CANONICAL_ORIGIN}/`,
                  email: "mailto:himanshu@aheadterra.com",
                  sameAs: [
                    "https://www.instagram.com/aheadterra",
                    "https://www.fiverr.com/himanshutiwari",
                    "https://www.linkedin.com/in/himanshu-tiwari-b32a602b/",
                  ],
                  contactPoint: [
                    {
                      "@type": "ContactPoint",
                      telephone: "+91-9336254564",
                      contactType: "customer support",
                      areaServed: ["IN", "Delhi NCR", "Uttar Pradesh"],
                      availableLanguage: ["en", "hi"],
                    },
                  ],
                },
                {
                  "@type": "Person",
                  "@id": personId,
                  name: "Himanshu Tiwari",
                  alternateName: ["Astrobhai"],
                  url: `${CANONICAL_ORIGIN}/astrobhai`,
                  jobTitle: "Psychic, Tarot Reader, Vedic Astrologer",
                  worksFor: { "@id": orgId },
                  sameAs: [
                    "https://www.fiverr.com/himanshutiwari",
                    "https://www.asknebula.com/app/expert/927d1789-984b-48a1-8e65-a74a6239d955",
                  ],
                },
              ],
            }),
          }}
        />
        <ClientProvider>
          <NavBar />
          <SessionSyncProvider>{children}</SessionSyncProvider>
          <Footer />
          <UniversalInlineEditor />
          <CmsPageBindings />
          <CmsBlocksRenderer />
        </ClientProvider>
        <ClientVisitLogger />
        <ImageFallbackGuard />
        <VisitorWidget />
        <Analytics />
        </div>
      </body>
    </html>
  );
}


