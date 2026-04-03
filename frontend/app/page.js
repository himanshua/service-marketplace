import { Suspense } from 'react';
import PageClient from "./PageClient";

export const metadata = {
  title: "AheadTerra – Psychic & Jyotishvidya Readings",
  description:
    "Beej Mantra meditations, Jyotishashastra lessons, Himanshu Tiwari’s services, 12 Houses, 9 Planets, Nakshatra wheel, Fiverr best-sellers, and Astrobhai (former Nebula psychic)—everything on AheadTerra.",
  keywords: [
    "AheadTerra",
    "Himanshu Tiwari",
    "Astrobhai",
    "Nebula psychic",
    "Nebula horoscope",
    "asknebula",
    "Jyotishavidya readings",
    "Beej mantra",
    "12 houses astrology",
    "nine planets",
    "Nakshatra list",
    "Fiverr astrology gigs",
    "psychic readings USA",
    "Vedic astrology school"
  ],
  openGraph: {
    title: "AheadTerra – Psychic & Jyotishvidya Readings",
    description: "Explore mantras, Bhava guides, Navamsha career notes, services, and Nakshatra resources.",
    url: "https://aheadterra.com",
    siteName: "AheadTerra",
    images: [
      { url: "https://aheadterra.com/images/Ganesha1.JPG", width: 1200, height: 630, alt: "Beej Mantra welcome art" },
      { url: "https://aheadterra.com/images/Destiny.jpg", width: 1200, height: 630, alt: "Jyotishashastra destiny collage" },
      { url: "https://aheadterra.com/images/Naseeb.JPG", width: 1200, height: 630, alt: "Jyotish is divination reminder" },
      { url: "https://aheadterra.com/images/Naseeb1.jpg", width: 1200, height: 630, alt: "Nepali fortune proverb poster" },
      { url: "https://aheadterra.com/images/himanshu-tiwari-og.jpg", width: 1200, height: 630, alt: "Himanshu Tiwari portrait" },
      { url: "https://aheadterra.com/images/12-house4.JPG", width: 1200, height: 630, alt: "Twelve houses illustration" },
      { url: "https://aheadterra.com/images/9-planets.png", width: 1200, height: 630, alt: "Nine planets graphic" },
      { url: "https://aheadterra.com/images/Earth_flag.jpg", width: 1200, height: 630, alt: "AheadTerra Earth flag" },
      { url: "https://aheadterra.com/images/signup-reminder.jpg", width: 1200, height: 630, alt: "Join AheadTerra graphic" },
      { url: "https://aheadterra.com/images/reading.jpg", width: 1200, height: 630, alt: "Jyotishavidya reading instructions" },
      { url: "https://aheadterra.com/images/webdeveloper1.jpeg", width: 1200, height: 630, alt: "Web development services" },
      { url: "https://aheadterra.com/images/person.jpg", width: 1200, height: 630, alt: "Become the person you seek" },
      { url: "https://aheadterra.com/images/career.jpg", width: 1200, height: 630, alt: "Career from Navamsha insight" },
      { url: "https://aheadterra.com/images/Himanshu-Tiwari.png", width: 1200, height: 630, alt: "Full-stack services poster" },
      { url: "https://aheadterra.com/images/bestsellers.jpeg", width: 1200, height: 630, alt: "Best-selling Fiverr readings" },
      { url: "https://aheadterra.com/images/mars-valley.jpg", width: 1200, height: 630, alt: "Visit the Mars Valley poster" },
      { url: "https://aheadterra.com/images/mars-spacecraft.jpg", width: 1200, height: 630, alt: "Mars mission spacecraft" },
      { url: "https://aheadterra.com/images/jyotisha-topics.jpg", width: 1200, height: 630, alt: "Jyotisha topics overview" },
      { url: "https://aheadterra.com/images/nakshatra-wheel.png", width: 1200, height: 630, alt: "27 Nakshatra wheel" },
      { url: "https://aheadterra.com/images/Ganesha1.JPG", width: 1200, height: 630, alt: "Beej Mantra welcome art" }

    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "AheadTerra – Psychic & Jyotishvidya Readings",
    description: "Share Beej mantra teachings, Bhava guides, services, and Nakshatra resources with friends.",
    images: [
      "https://aheadterra.com/images/Ganesha1.JPG",
      "https://aheadterra.com/images/Destiny.jpg",
      "https://aheadterra.com/images/Naseeb.JPG",
      "https://aheadterra.com/images/Naseeb1.jpg",
      "https://aheadterra.com/images/himanshu-tiwari-og.jpg",
      "https://aheadterra.com/images/12-house4.JPG",
      "https://aheadterra.com/images/9-planets.png",
      "https://aheadterra.com/images/Earth_flag.jpg",
      "https://aheadterra.com/images/signup-reminder.jpg",
      "https://aheadterra.com/images/reading.jpg",
      "https://aheadterra.com/images/webdeveloper1.jpeg",
      "https://aheadterra.com/images/person.jpg",
      "https://aheadterra.com/images/career.jpg",
      "https://aheadterra.com/images/Himanshu-Tiwari.png",
      "https://aheadterra.com/images/bestsellers.jpeg",
      "https://aheadterra.com/images/mars-valley.jpg",
      "https://aheadterra.com/images/mars-spacecraft.jpg",
      "https://aheadterra.com/images/jyotisha-topics.jpg",
      "https://aheadterra.com/images/nakshatra-wheel.png",
      "https://aheadterra.com/images/Ganesha1.JPG",

    ]
  }
};

export default function Home() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PageClient />
    </Suspense>
  );
}
