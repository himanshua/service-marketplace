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

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: {
    default: "AheadTerra",
    template: "%s | AheadTerra",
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
    title: "AheadTerra",
    description:
      "AheadTerra services gateway for astrology, web development, real estate, tax consultant, travel, security, and related offerings.",
    url: "https://aheadterra.com",
    siteName: "AheadTerra",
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
    title: "AheadTerra",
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
  return (
    <html lang="en">
      <head />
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
        <ImageFallbackGuard />
        <VisitorWidget />
        <Analytics />
      </body>
    </html>
  );
}


