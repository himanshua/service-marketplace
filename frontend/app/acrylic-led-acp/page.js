import AcrylicLedAcpClient from "./AcrylicLedAcpClient";

const SITE_URL = "https://aheadterra.com";
const PAGE_URL = `${SITE_URL}/acrylic-led-acp`;
const pageTitle = "Custom Acrylic LED Photo Frames, Sign Holders & ACP Displays | AheadTerra";
const pageDescription =
  "Shop custom LED acrylic photo frames and devotional showpieces from $10, acrylic and ACP tabletop displays for $50, and A4/A5 acrylic sign stands from $5. Custom acrylic cutting, bending, signboards and LED boards also available. Free standard shipping.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: pageTitle },
  description: pageDescription,
  keywords: [
    "custom acrylic LED photo frame",
    "Ram Darbar acrylic LED showpiece",
    "custom deity photo acrylic showpiece",
    "personalized acrylic photo frame India",
    "acrylic sign holder A4",
    "acrylic L-shaped stand A5",
    "acrylic T-shaped sign holder",
    "acrylic tabletop display",
    "ACP tabletop display work",
    "acrylic cutting and bending service",
    "custom acrylic signboard",
    "LED acrylic board India",
    "custom ACP signboard",
    "acrylic photo frame with free shipping",
  ],
  authors: [{ name: "AheadTerra" }],
  publisher: "AheadTerra",
  category: "Acrylic, LED and ACP products",
  alternates: { canonical: "/acrylic-led-acp" },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: `${SITE_URL}/images/Ramdarbar3.jpg`,
        secureUrl: `${SITE_URL}/images/Ramdarbar3.jpg`,
        type: "image/jpeg",
        width: 1200,
        height: 1600,
        alt: "Clear acrylic LED Ram Darbar devotional photo display example",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: [`${SITE_URL}/images/Ramdarbar3.jpg`],
    creator: "@aheadterra",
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
};

export default function AcrylicLedAcpPage() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${PAGE_URL}#page`,
        url: PAGE_URL,
        name: pageTitle,
        description: pageDescription,
        primaryImageOfPage: `${SITE_URL}/images/Ramdarbar3.jpg`,
      },
      {
        "@type": "ItemList",
        name: "Custom acrylic, LED and ACP products",
        numberOfItems: 4,
        itemListElement: [
          { position: 1, name: "Custom LED acrylic photo frame or devotional showpiece", price: "10", image: "/images/Ramdarbar1.jpg" },
          { position: 2, name: "Acrylic and ACP tabletop display task", price: "50", image: "/images/Ramdarbar5.jpg" },
          { position: 3, name: "A5 acrylic L-shaped display stand", price: "5", image: "/images/Ramdarbar6.jpg" },
          { position: 4, name: "A4 acrylic T-shaped sign holder", price: "5", image: "/images/Ramdarbar6.jpg" },
        ].map((item) => ({
          "@type": "ListItem",
          position: item.position,
          item: {
            "@type": "Product",
            name: item.name,
            image: `${SITE_URL}${item.image}`,
            offers: {
              "@type": "Offer",
              price: item.price,
              priceCurrency: "USD",
              availability: "https://schema.org/InStock",
              url: PAGE_URL,
              shippingDetails: {
                "@type": "OfferShippingDetails",
                shippingRate: { "@type": "MonetaryAmount", value: "0", currency: "USD" },
                shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
              },
            },
          },
        })),
      },
      {
        "@type": "Service",
        name: "Custom acrylic and ACP fabrication services",
        serviceType: ["Acrylic cutting", "Acrylic bending", "Acrylic photo frames", "LED boards", "Acrylic signboards", "ACP signboards"],
        provider: { "@type": "Organization", name: "AheadTerra", url: SITE_URL },
        areaServed: "Worldwide",
        url: PAGE_URL,
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <AcrylicLedAcpClient />
    </>
  );
}