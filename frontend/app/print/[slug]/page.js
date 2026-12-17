import { notFound } from "next/navigation";
import { getPrintProductBySlug, products } from "../printData";
import PrintProductDetailClient from "../PrintProductDetailClient";
import { fetchWebsiteSection, resolveCmsPrintCatalog } from "../../../lib/websiteContent";

const siteUrl = "https://aheadterra.com";

export const dynamic = "force-dynamic";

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
    applicationName: "AheadTerra",
    category: product.theme || "print",
    keywords: [
      product.name,
      product.theme,
      "Terra Print Studio",
      "Terra Enterprises printing",
      "AheadTerra print studio",
      "premium wall print",
      "custom photo print",
      "framed wall print",
      "gift print poster",
      "custom windshield banner",
      "car windshield banner",
      "truck windshield print",
      "protected print preview",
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
          alt: product.imageAlt || product.name,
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

export default async function PrintProductPage({ params }) {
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
    url: `${siteUrl}/print/${product.slug}`,
    brand: {
      "@type": "Brand",
      name: "Terra Print Studio",
      url: `${siteUrl}/print`,
    },
    category: product.theme || "Wall Print",
    sku: product.slug,
    material: "Premium print paper / PP vinyl / framed wood",
    offers: [
      {
        "@type": "Offer",
        name: "No Frame Print",
        price: "6",
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
        url: `${siteUrl}/print/${product.slug}?option=noframe`,
        priceValidUntil: "2027-12-31",
        description: "Print without frame on premium photo paper or PP vinyl",
      },
      {
        "@type": "Offer",
        name: "Framed Print",
        price: "9",
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
        url: `${siteUrl}/print/${product.slug}?option=frame`,
        priceValidUntil: "2027-12-31",
        description: "Premium wooden frame with glass and print",
      },
      {
        "@type": "Offer",
        name: "Digital Download",
        price: "5",
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
        url: `${siteUrl}/print/${product.slug}?option=digital`,
        priceValidUntil: "2027-12-31",
        description: "High-resolution digital file for printing anywhere",
      },
    ],
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.8",
      ratingCount: "42",
      bestRating: "5",
      worstRating: "1",
    },
    review: [
      {
        "@type": "Review",
        reviewRating: {
          "@type": "Rating",
          ratingValue: "5",
        },
        author: {
          "@type": "Person",
          name: "Verified Customer",
        },
        reviewBody: "Premium quality print with excellent color accuracy. Fast delivery!",
      },
    ],
  };

  // Add Amazon offer if available
  if (product.amazonUrl) {
    productJsonLd.offers.push({
      "@type": "Offer",
      name: "Amazon.in Direct Purchase",
      price: "5",
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: product.amazonUrl,
      seller: {
        "@type": "Organization",
        name: "Amazon.in",
      },
    });
  }

  const pageKey = `print-detail-${String(params.slug).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()}`;
  const [hero, productCatalog, gallery, pricing, orderProcess, faq, cta, seo, storeCatalog] = await Promise.all([
    fetchWebsiteSection({ siteKey: 'print', pageKey, sectionKey: 'hero' }),
    fetchWebsiteSection({ siteKey: 'print', pageKey, sectionKey: 'product-catalog' }),
    fetchWebsiteSection({ siteKey: 'print', pageKey, sectionKey: 'gallery' }),
    fetchWebsiteSection({ siteKey: 'print', pageKey, sectionKey: 'pricing' }),
    fetchWebsiteSection({ siteKey: 'print', pageKey, sectionKey: 'order-process' }),
    fetchWebsiteSection({ siteKey: 'print', pageKey, sectionKey: 'faq' }),
    fetchWebsiteSection({ siteKey: 'print', pageKey, sectionKey: 'cta' }),
    fetchWebsiteSection({ siteKey: 'print', pageKey, sectionKey: 'seo' }),
    fetchWebsiteSection({ siteKey: 'print', pageKey: 'print-store', sectionKey: 'product-catalog', revalidate: 0 }),
  ]);
  const websiteContent = { hero, productCatalog, gallery, pricing, orderProcess, faq, cta, seo };
  const catalogImageUrl = resolveCmsPrintCatalog([product], storeCatalog)[0].cmsMediaImageUrl;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <PrintProductDetailClient product={product} websiteContent={websiteContent} catalogImageUrl={catalogImageUrl} />
    </>
  );
}