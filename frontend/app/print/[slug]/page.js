import { notFound } from "next/navigation";
import { getPrintProductBySlug, products } from "../printData";
import PrintProductDetailClient from "../PrintProductDetailClient";
import { fetchWebsiteSection, resolveCmsPrintCatalog, serializeCmsJsonLd } from "../../../lib/websiteContent";

const siteUrl = "https://aheadterra.com";

export const dynamic = "force-dynamic";

function getImageType(imagePath) {
  const pathname = new URL(imagePath, siteUrl).pathname.toLowerCase();
  if (pathname.endsWith(".png")) return "image/png";
  if (pathname.endsWith(".webp")) return "image/webp";
  if (pathname.endsWith(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

function getDetailPageKey(slug) {
  return `print-detail-${String(slug).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase()}`;
}

function absoluteUrl(value) {
  return new URL(value, siteUrl).toString();
}

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }) {
  const product = getPrintProductBySlug(params.slug);
  if (!product) return {};
  const pageKey = getDetailPageKey(product.slug);
  const [hero, seo, storeCatalog] = await Promise.all([
    fetchWebsiteSection({ siteKey: "print", pageKey, sectionKey: "hero", revalidate: 0 }),
    fetchWebsiteSection({ siteKey: "print", pageKey, sectionKey: "seo", revalidate: 0 }),
    fetchWebsiteSection({ siteKey: "print", pageKey: "print-store", sectionKey: "product-catalog", revalidate: 0 }),
  ]);
  const catalogProduct = resolveCmsPrintCatalog([product], storeCatalog)[0];
  const socialImage = catalogProduct.cmsMediaImageUrl || catalogProduct.cmsImageUrl || product.shareImage || product.image;
  const title = seo?.seoTitle || hero?.title || product.seoTitle || `${product.name} | Terra Print Studio by AheadTerra`;
  const description = seo?.seoDescription || hero?.subtitle || product.seoDescription || `${product.description} Order photo paper, PP vinyl, frame, or no-frame print options from Terra Print Studio with protected preview and secure checkout.`;
  const keywords = [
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
    ...(seo?.seoKeywords || []).map((entry) => entry.keyword).filter(Boolean),
  ];
  const canonical = seo?.canonicalUrl || `/print/${product.slug}`;

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    applicationName: "AheadTerra",
    category: product.theme || "print",
    keywords,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: absoluteUrl(canonical),
      siteName: "AheadTerra",
      type: "website",
      locale: "en_IN",
      images: [
        {
          url: absoluteUrl(socialImage),
          secureUrl: absoluteUrl(socialImage),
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
      images: [absoluteUrl(socialImage)],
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

  const pageKey = getDetailPageKey(product.slug);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.seoDescription || product.description,
    image: [absoluteUrl(product.shareImage || product.image)],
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

  const fetchDetailSection = (sectionKey) => fetchWebsiteSection({ siteKey: 'print', pageKey, sectionKey, revalidate: 0 });
  const [hero, productCatalog, gallery, pricing, orderProcess, faq, cta, seo, storeCatalog] = await Promise.all([
    fetchDetailSection('hero'),
    fetchDetailSection('product-catalog'),
    fetchDetailSection('gallery'),
    fetchDetailSection('pricing'),
    fetchDetailSection('order-process'),
    fetchDetailSection('faq'),
    fetchDetailSection('cta'),
    fetchDetailSection('seo'),
    fetchWebsiteSection({ siteKey: 'print', pageKey: 'print-store', sectionKey: 'product-catalog', revalidate: 0 }),
  ]);
  const websiteContent = { hero, productCatalog, gallery, pricing, orderProcess, faq, cta, seo };
  const catalogProduct = resolveCmsPrintCatalog([product], storeCatalog)[0];
  const detailProduct = { ...product, name: catalogProduct.cmsName, description: catalogProduct.cmsDescription };
  productJsonLd.name = hero?.title || catalogProduct.cmsName;
  productJsonLd.description = seo?.seoDescription || hero?.subtitle || catalogProduct.cmsDescription;
  productJsonLd.category = productCatalog?.title || product.theme || "Wall Print";
  productJsonLd.image = [absoluteUrl(catalogProduct.cmsMediaImageUrl || catalogProduct.cmsImageUrl || product.shareImage || product.image)];
  if (seo?.canonicalUrl) productJsonLd.url = absoluteUrl(seo.canonicalUrl);
  const printPricing = pricing?.printPricing;
  if (printPricing && typeof printPricing === "object") {
    const exchangeRate = Number.isFinite(printPricing.usdToInrRate) && printPricing.usdToInrRate > 0 ? printPricing.usdToInrRate : 95;
    const minUsd = Number.isFinite(printPricing.minimumPrintUsd) && printPricing.minimumPrintUsd >= 0 ? printPricing.minimumPrintUsd : 6;
    const priceUsd = (amount) => Math.max(minUsd, Math.ceil(amount / exchangeRate));
    const priceOptions = Array.isArray(printPricing.sizes) ? printPricing.sizes : [];
    const paperAddOn = Array.isArray(printPricing.paperTypes) ? Number(printPricing.paperTypes[0]?.add) || 0 : 0;
    if (priceOptions.length) {
      productJsonLd.offers[0].price = String(priceUsd(Math.min(...priceOptions.map((option) => Number(option.noFrame) || 0)) + paperAddOn));
      productJsonLd.offers[1].price = String(priceUsd(Math.min(...priceOptions.map((option) => Number(option.frame) || 0)) + paperAddOn));
    }
    if (Number.isFinite(printPricing.digitalDownloadUsd)) productJsonLd.offers[2].price = String(printPricing.digitalDownloadUsd);
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeCmsJsonLd(productJsonLd) }}
      />
      <PrintProductDetailClient key={product.slug} product={detailProduct} websiteContent={websiteContent} catalogImageUrl={catalogProduct.cmsMediaImageUrl || catalogProduct.cmsImageUrl} />
    </>
  );
}