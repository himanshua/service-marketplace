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
  metadataBase: new URL("https://astro.aheadterra.com"),
  title: "AheadTerra - astrobhai nebula",
  description:
    "astrobhai.in 10K followers • 0 following. Find your perfect spouse, career, and life path ✨ Astrologer | Business Leader | Robotics Engineer. DM me to secure your future journey 🚀 🔮",
  keywords:
    "astrobhai, nebula, astrobhai.in, astrologer, business leader, robotics engineer, spouse, career, life path",
  openGraph: {
    title: "AheadTerra - astrobhai nebula",
    description:
      "Find your perfect spouse, career, and life path ✨ Astrologer | Business Leader | Robotics Engineer",
    images: ["/images/Himanshu-Tiwari.png"],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/Himanshu-Tiwari.png"],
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


