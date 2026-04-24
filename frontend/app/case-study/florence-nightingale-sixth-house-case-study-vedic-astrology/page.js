import CaseStudyPageTemplate from "../CaseStudyPageTemplate";
import { CASE_STUDY_DATA } from "../caseStudyData";

const data = CASE_STUDY_DATA.nightingale;

export const metadata = {
  metadataBase: new URL("https://astro.aheadterra.com"),
  title: data.title,
  description: data.description,
  keywords: data.keywords,
  alternates: {
    canonical: data.pageUrl,
  },
  openGraph: {
    title: data.title,
    description: data.description,
    url: data.pageUrl,
    type: "article",
    images: [
      {
        url: data.images[2],
        width: 1200,
        height: 630,
        alt: data.imageAlts[2],
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: data.title,
    description: data.description,
    images: [data.images[2]],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function NightingaleCaseStudyPage() {
  return <CaseStudyPageTemplate data={data} />;
}
