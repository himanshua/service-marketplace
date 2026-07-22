import { notFound } from "next/navigation";
import { getPrintProductBySlug, products } from "../printData";
import PrintProductDetailClient from "../PrintProductDetailClient";

const siteUrl = "https://aheadterra.com";

function getImageType(imagePath) {
  if (imagePath.endsWith(".png")) return "image/png";
  if (imagePath.endsWith(".webp")) return "image/webp";
  if (imagePath.endsWith(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }) {
  const product = getPrintProductBySlug(params.slug);
  if (!product) return {};
  const socialImage = product.shareImage || product.image;
  const title = product.seoTitle || `${product.name} | Terra Print Studio by AheadTerra`;
  const description = product.seoDescription || `${product.description} Order photo paper, PP vinyl, frame, or no-frame print options from Terra Print Studio with protected preview and secure checkout.`;

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    keywords: [
      product.name,
      product.theme,
      "Terra Print Studio",
      "Terra Enterprises printing",
      "AheadTerra print studio",
      "premium wall print",
      "photo frame printing Lucknow",
      "gift poster printing",
      "custom windshield banner",
      "car windshield banner",
      "truck windshield print",
      "protected print preview",
      "framed wall print",
      "photo paper print",
      "PP vinyl print",
      ...(product.seoKeywords || []),
    ],
    alternates: { canonical: `/print/${product.slug}` },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/print/${product.slug}`,
      siteName: "AheadTerra",
      type: "website",
      locale: "en_IN",
      images: [
        {
          url: `${siteUrl}${socialImage}`,
          secureUrl: `${siteUrl}${socialImage}`,
          type: getImageType(socialImage),
          width: 1200,
          height: 630,
          alt: product.imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${siteUrl}${socialImage}`],
      site: "@aheadterra",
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
}

export default function PrintProductPage({ params }) {
  const product = getPrintProductBySlug(params.slug);

  if (!product) {
    notFound();
  }

  const socialImage = product.shareImage || product.image;
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.seoDescription || product.description,
    image: [`${siteUrl}${socialImage}`],
    brand: {
      "@type": "Brand",
      name: "Terra Print Studio",
    },
    category: product.theme,
    url: `${siteUrl}/print/${product.slug}`,
    offers: {
      "@type": "Offer",
      price: "5",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${siteUrl}/print/${product.slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <PrintProductDetailClient product={product} />
    </>
  );
}