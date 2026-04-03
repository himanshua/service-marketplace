import { Suspense } from "react";
import PageClient from "./PageClient";

export const metadata = {
  title: "Web Development Services – AheadTerra",
  description:
    "Hire Himanshu Tiwari for MERN/Next.js development: dashboards, marketplaces, APIs, and consulting.",
  openGraph: {
    title: "Web Development Services – AheadTerra",
    description:
      "MERN/Next.js development services by Himanshu Tiwari.",
    url: "https://aheadterra.com/web-development",
    siteName: "AheadTerra",
    images: [
      {
        url: "https://aheadterra.com/images/Himanshu-Tiwari.png",
        width: 1200,
        height: 630,
        alt: "Himanshu Tiwari MERN/Next.js Developer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Web Development Services – AheadTerra",
    description:
      "MERN/Next.js development services by Himanshu Tiwari.",
    images: ["https://aheadterra.com/images/Himanshu-Tiwari.png"],
  },
};

export default function WebDevelopmentPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PageClient />
    </Suspense>
  );
}
