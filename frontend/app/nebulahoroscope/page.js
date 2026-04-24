import { redirect } from "next/navigation";

const SITE_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Nebula Horoscope — Astrobhai (Himanshu Tiwari) | AheadTerra",
  description: "Former Nebula psychic Astrobhai is now on AheadTerra. Start a chat with Himanshu Tiwari.",
  keywords: [
    "nebula horoscope astrobhai",
    "himanshu tiwari psychic",
    "former nebula psychic",
    "astrobhai aheadterra",
    "astrology chat consultation",
  ],
  alternates: {
    canonical: "/astrobhai",
  },
};

export default function NebulaHoroscopeAliasPage() {
  redirect("/astrobhai");
}
