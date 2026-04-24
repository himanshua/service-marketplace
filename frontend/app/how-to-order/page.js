import HowToOrderClient from "./HowToOrderClient";

const SITE_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "How to Order | AheadTerra",
  description: "How to order astrology and tarot services on AheadTerra.",
  keywords: [
    "how to order astrology reading",
    "tarot booking steps",
    "aheadterra order guide",
    "astrology service checkout",
    "how to book consultation",
  ],
  alternates: {
    canonical: "/how-to-order",
  },
  openGraph: {
    title: "How to Order | AheadTerra",
    description: "How to order astrology and tarot services on AheadTerra.",
    url: `${SITE_URL}/how-to-order`,
    type: "website",
  },
};

export default function HowToOrderPage() {
  return <HowToOrderClient />;
}