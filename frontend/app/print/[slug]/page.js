import { notFound } from "next/navigation";
import { getPrintProductBySlug, products } from "../printData";
import PrintProductDetailClient from "../PrintProductDetailClient";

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

  return {
    metadataBase: new URL("https://aheadterra.com"),
    title: `${product.name} | AheadTerra Print Studio`,
    description: `${product.name} premium wall print with protected preview, secure checkout, digital delivery, and frame or no-frame print options from AheadTerra.`,
    keywords: [
      product.name,
      product.theme,
      "AheadTerra print studio",
      "premium wall print",
      "protected print preview",
      "framed wall print",
      "photo paper print",
      "PP vinyl print",
    ],
    alternates: { canonical: `/print/${product.slug}` },
    openGraph: {
      title: `${product.name} | AheadTerra Print Studio`,
      description: `${product.description} Order as a premium wall print with secure checkout and delivery after payment verification.`,
      url: `https://aheadterra.com/print/${product.slug}`,
      siteName: "AheadTerra",
      type: "website",
      images: [
        {
          url: `https://aheadterra.com${socialImage}`,
          secureUrl: `https://aheadterra.com${socialImage}`,
          type: getImageType(socialImage),
          width: 1200,
          height: 630,
          alt: product.imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | AheadTerra Print Studio`,
      description: `${product.name} premium wall print with protected preview and secure checkout from AheadTerra.`,
      images: [`https://aheadterra.com${socialImage}`],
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

  return <PrintProductDetailClient product={product} />;
}