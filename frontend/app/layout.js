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

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: "Terra – Psychic & Jyotishvidya Readings",
  description: "Get your unique reading from Himanshu Tiwari! Connect now.",
  alternates: {
    canonical: "/",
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
  authors: [{ name: "Himanshu Tiwari" }],
  creator: "Himanshu Tiwari",
  publisher: "AheadTerra",
  keywords: ["psychic", "jyotishvidya", "readings", "astrology", "tarot", "Himanshu Tiwari", "Astrobhai", "Nebula psychic", "Nebula horoscope", "asknebula", "Terra"],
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
  openGraph: {
    title: "Terra – Psychic & Jyotishvidya Readings",
    description: "Discover Terra and connect with the best online psychic.",
    url: "https://aheadterra.com",
    siteName: "Terra",
    // Removed default images so route-level `head.js` can provide page-specific OG images
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Terra – Psychic & Jyotishvidya Readings",
    description: "Discover Terra and connect with the best online psychic.",
    // No global twitter image; pages should set `twitter:image` when needed
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
    <head>
    {/* Primary meta tags */}
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="author" content="Himanshu Tiwari" />
    <meta name="publisher" content="astrobhai" />
    <meta name="keywords" content="psychic, jyotishvidya, readings, astrology, tarot, astrobhai, nebula psychic, nebula horoscope, asknebula, USA, Himanshu Tiwari, Terra" />
    <meta name="geo.region" content="US" />
    <meta name="geo.placename" content="United States" />
    <meta name="geo.position" content="37.0902;-95.7129" />
    <meta name="ICBM" content="37.0902, -95.7129" />
    <meta httpEquiv="Content-Language" content="en-us" />
    <Script
      src="https://www.googletagmanager.com/gtag/js?id=G-JX0YXZTKJF"
      strategy="afterInteractive"
    />
    <Script id="gtag-init" strategy="afterInteractive">
      {`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-JX0YXZTKJF');
      `}
    </Script>
    </head>

      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": "https://aheadterra.com/#website",
                  url: "https://aheadterra.com/",
                  name: "AheadTerra",
                  inLanguage: "en-US",
                },
                {
                  "@type": "Person",
                  "@id": "https://aheadterra.com/#himanshu-tiwari",
                  name: "Himanshu Tiwari",
                  alternateName: ["Astrobhai"],
                  url: "https://aheadterra.com/astrobhai",
                  jobTitle: "Psychic, Tarot Reader, Vedic Astrologer",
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
        <VisitorWidget />
        <Analytics />
      </body>
    </html>
  );
}


