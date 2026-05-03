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
    images: ["/images/Himanshu-Tiwari1.jpg"],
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
      <head />
      <body
        style={{
          position: "relative",
          minHeight: "100vh",
          background: "#0f2a37",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 0,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(180deg, #1b140d 0%, #12313b 56%, #0f2a37 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "35vh",
              background: "url('/images/wiki/home_bg_lion_pattern_drawing.jpg') center top / cover no-repeat",
              opacity: 0.78,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "url('/images/wiki/home_bg_peacock_drawing.png') center 76% / 1050px auto no-repeat",
              opacity: 0.62,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              bottom: 0,
              width: "12vw",
              minWidth: 56,
              maxWidth: 180,
              background:
                "linear-gradient(180deg, rgba(17, 41, 50, 0.1) 0%, rgba(17, 41, 50, 0.08) 100%), url('/images/wiki/home_bg_peacock_drawing.png') center / cover no-repeat",
              opacity: 0.94,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              width: "12vw",
              minWidth: 56,
              maxWidth: 180,
              background:
                "linear-gradient(180deg, rgba(17, 41, 50, 0.1) 0%, rgba(17, 41, 50, 0.08) 100%), url('/images/wiki/home_bg_peacock_drawing.png') center / cover no-repeat",
              opacity: 0.94,
            }}
          />
        </div>
        <div style={{ position: "relative", zIndex: 1 }}>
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


