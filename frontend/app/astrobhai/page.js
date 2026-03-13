import AstrobhaiClient from "./AstrobhaiClient";

export const metadata = {
  title: "Astrobhai (Nebula Psychic) — Himanshu Tiwari | AheadTerra",
  description:
    "Astrobhai is now Himanshu Tiwari. Formerly available on Nebula (asknebula.com) for psychic, tarot, and astrology chats. Start a chat here or connect on Fiverr.",
  alternates: {
    canonical: "/astrobhai",
  },
  keywords: [
    "Astrobhai",
    "astro bhai",
    "Nebula psychic",
    "Nebula astrology",
    "Nebula horoscope",
    "asknebula",
    "psychic chat",
    "tarot reading",
    "astrology",
    "Himanshu Tiwari",
    "AheadTerra",
    "Jyotishavidya",
  ],
  openGraph: {
    title: "Astrobhai — Himanshu Tiwari (Former Nebula Psychic)",
    description:
      "Start a private psychic chat with Astrobhai (Himanshu Tiwari). Connect via AheadTerra or Fiverr.",
    url: "https://aheadterra.com/astrobhai",
    siteName: "AheadTerra",
    images: [
      {
        url: "https://aheadterra.com/images/astrobhai.JPG",
        width: 1200,
        height: 630,
        alt: "Astrobhai — Himanshu Tiwari",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Astrobhai — Himanshu Tiwari",
    description:
      "Former Nebula psychic Astrobhai is now on AheadTerra. Ask your question and start a chat.",
    images: ["https://aheadterra.com/images/astrobhai.JPG"],
  },
};

export default function AstrobhaiPage() {
  return <AstrobhaiClient />;
}
