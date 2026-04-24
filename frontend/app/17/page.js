import "../globals.css";
import "../profile/profile.css";
import Page17Client from "./Page17Client";

export const metadata = {
  title: "Pushya Nakshatra - Sidhya",
  description: "Pushya Nakshatra guidance and meaning on AheadTerra Astrology.",
  keywords: [
    "pushya nakshatra meaning",
    "pushya nakshatra sidhya",
    "nakshatra astrology guidance",
    "vedic astrology pushya",
    "guru nakshatra significance",
  ],
  alternates: {
    canonical: "https://astro.aheadterra.com/17",
  },
  openGraph: {
    title: "Pushya Nakshatra - Sidhya",
    description: "Pushya Nakshatra guidance and meaning on AheadTerra Astrology.",
    url: "https://astro.aheadterra.com/17",
    type: "article",
  },
};

export default function Page17() {
  return <Page17Client />;
}
