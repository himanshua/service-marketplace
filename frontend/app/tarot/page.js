import PickACardTarotClient from "./PickACardTarotClient";

export const metadata = {
  title: "Pick a Card Tarot – AheadTerra",
  description:
    "Shuffle a digital tarot deck for a rapid one-card draw or upgrade into a ten-card planning spread inside this AheadTerra beta.",
  keywords: ["tarot", "digital tarot", "aheadterra", "card reading", "planning"],
  openGraph: {
    title: "Pick a Card Tarot – AheadTerra",
    description:
      "Draw a rapid insight card or unlock a full ten-card spread with PayPal inside this AheadTerra interactive tarot beta.",
    url: "https://aheadterra.com/tarot",
    siteName: "AheadTerra",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pick a Card Tarot – AheadTerra",
    description:
      "Shuffle a digital tarot deck anytime and unlock premium spreads with PayPal in the AheadTerra beta.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PickACardTarotPage() {
  return <PickACardTarotClient />;
}
