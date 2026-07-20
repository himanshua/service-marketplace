import { notFound } from "next/navigation";
import { getPrintProductBySlug, products } from "../printData";
import PrintProductDetailClient from "../PrintProductDetailClient";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }) {
  const product = getPrintProductBySlug(params.slug);
  if (!product) return {};

  return {
    metadataBase: new URL("https://aheadterra.com"),
    title: `${product.name} | AheadTerra Print Studio`,
    description: `${product.name} with watermarked AI preview, download option, and hard-copy ordering with or without frame.`,
    alternates: { canonical: `/print/${product.slug}` },
    openGraph: {
      title: `${product.name} | AheadTerra Print Studio`,
      description: product.description,
      url: `https://aheadterra.com/print/${product.slug}`,
      siteName: "AheadTerra",
      type: "website",
      images: [
        {
          url: `https://aheadterra.com${product.image}`,
          secureUrl: `https://aheadterra.com${product.image}`,
          type: "image/jpeg",
          width: 1200,
          height: 630,
          alt: product.imageAlt,
        },
      ],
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