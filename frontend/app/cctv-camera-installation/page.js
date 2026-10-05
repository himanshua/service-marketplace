import CctvInstallationClient from "./CctvInstallationClient";

const SITE_URL = "https://aheadterra.com";
const PAGE_URL = `${SITE_URL}/cctv-camera-installation`;
const PAGE_TITLE = "CCTV Camera Installation with 6-Month Recording | AheadTerra";
const PAGE_DESCRIPTION =
  "Request full CCTV camera installation with six-month recording requested for $30. Share your site address and camera needs for a coverage and storage compatibility review.";
const CAMERA_IMAGE = `${SITE_URL}/images/Ramdarbar7.jpg`;

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  keywords: [
    "CCTV camera installation",
    "CCTV installation with recording",
    "six month CCTV recording",
    "security camera installation near me",
    "outdoor Wi-Fi CCTV camera installation",
    "home security camera setup",
    "CCTV installation service India",
    "security camera installation service",
    "CCTV site survey and installation",
  ],
  authors: [{ name: "AheadTerra" }],
  publisher: "AheadTerra",
  category: "CCTV and security camera installation",
  alternates: { canonical: "/cctv-camera-installation" },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_IN",
    images: [{ url: CAMERA_IMAGE, secureUrl: CAMERA_IMAGE, type: "image/jpeg", alt: "Outdoor security camera installation example" }],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [CAMERA_IMAGE],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

export default function CctvCameraInstallationPage() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${PAGE_URL}#service`,
        name: "CCTV Camera Installation with Six-Month Recording",
        description: PAGE_DESCRIPTION,
        image: CAMERA_IMAGE,
        url: PAGE_URL,
        provider: { "@type": "Organization", name: "AheadTerra", url: SITE_URL },
        areaServed: "Contact provider to confirm service area",
        offers: {
          "@type": "Offer",
          price: "30",
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
          url: PAGE_URL,
          description: "Package request price. Site coverage, equipment, installation scope, and recording storage suitability must be confirmed.",
        },
      },
      { "@type": "WebPage", "@id": `${PAGE_URL}#webpage`, url: PAGE_URL, name: PAGE_TITLE, description: PAGE_DESCRIPTION, primaryImageOfPage: CAMERA_IMAGE, mainEntity: { "@id": `${PAGE_URL}#service` } },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <CctvInstallationClient />
    </>
  );
}