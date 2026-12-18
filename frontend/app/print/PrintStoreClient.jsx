"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { getWebsiteContentImage, resolveCmsPrintCatalog } from "../../lib/websiteContent";
import { paperTypes, products, shippingMethods, shippingRegions, shippingUsdToInrRate, sizes, zodiacRoseMap } from "./printData";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const RowShareMenu = dynamic(() => import("../components/RowShareMenu").then((module) => module.RowShareMenu), { ssr: false });
const USD_TO_INR_RATE = 95;
const DIGITAL_DOWNLOAD_USD = 5;
const MIN_PRINT_USD = 6;

function toUsdFromInr(inrAmount) {
  const safeInr = Number(inrAmount) || 0;
  return Math.max(MIN_PRINT_USD, Math.ceil(safeInr / USD_TO_INR_RATE));
}

function toInrFromUsd(usdAmount) {
  return Math.round((Number(usdAmount) || 0) * USD_TO_INR_RATE);
}

function formatUsdRange(range) {
  return `$${range[0].toFixed(2)} - $${range[1].toFixed(2)}`;
}

function formatInrRange(range) {
  return `~₹${Math.round(range[0] * shippingUsdToInrRate)} - ₹${Math.round(range[1] * shippingUsdToInrRate)}`;
}

export default function PrintStoreClient({ ganeshaCmsImageUrl = "", websiteContent = {} }) {
  const [selectedSize, setSelectedSize] = useState(sizes[0].id);
  const [selectedFrame, setSelectedFrame] = useState("no-frame");
  const [selectedPaper, setSelectedPaper] = useState("photo");
  const [fulfillmentMode, setFulfillmentMode] = useState("physical_print");
  const [selectedProductSlug, setSelectedProductSlug] = useState(products[0].slug);
  const [failedPreviewUrl, setFailedPreviewUrl] = useState("");
  const [selectedShippingRegion, setSelectedShippingRegion] = useState(shippingRegions[0].id);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState(shippingMethods[0].id);
  const [isAmazonCheckout, setIsAmazonCheckout] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customerDetails, setCustomerDetails] = useState({
    name: "",
    email: "",
    phone: "",
    country: "",
    city: "",
    postalCode: "",
    address: "",
  });
  const [orderSubmitStatus, setOrderSubmitStatus] = useState("idle");
  const [orderSubmitError, setOrderSubmitError] = useState("");
  const [locationStatus, setLocationStatus] = useState("");
  const [locationStatusType, setLocationStatusType] = useState("idle");
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("No file selected");

  const sizeMeta = useMemo(() => sizes.find((item) => item.id === selectedSize) || sizes[0], [selectedSize]);
  const paperMeta = useMemo(() => paperTypes.find((item) => item.id === selectedPaper) || paperTypes[0], [selectedPaper]);
  const shippingRegion = useMemo(() => shippingRegions.find((item) => item.id === selectedShippingRegion) || shippingRegions[0], [selectedShippingRegion]);
  const shippingMethod = useMemo(() => shippingMethods.find((item) => item.id === selectedShippingMethod) || shippingMethods[0], [selectedShippingMethod]);
  const shippingEstimate = shippingRegion.estimates[selectedShippingMethod] || shippingRegion.estimates[shippingMethods[0].id];
  const selectedShippingRange = selectedFrame === "frame" ? shippingEstimate.frame : shippingEstimate.noFrame;
  const selectedProduct = useMemo(() => products.find((item) => item.slug === selectedProductSlug) || products[0], [selectedProductSlug]);
  const isCustomUpload = selectedProductSlug === "custom";
  const isDigitalMode = fulfillmentMode === "digital_download";
  const selectedTheme = isCustomUpload ? "custom" : selectedProduct.theme;
  const catalogContentForPreview = websiteContent?.productCatalog || null;
  const selectedCatalogImage = resolveCmsPrintCatalog([selectedProduct], catalogContentForPreview)[0].cmsMediaImageUrl;
  const previewImageSrc = isCustomUpload
    ? previewUrl
    : selectedCatalogImage
      || (selectedProduct.slug === "ganesha-blessing-print" && ganeshaCmsImageUrl ? ganeshaCmsImageUrl : "")
      || selectedProduct.image;
  const isAmazonProduct = selectedProduct.isAmazonProduct || false;
  const hasAmazonOffer = Boolean(selectedProduct.amazonUrl);

  useEffect(() => {
    setFailedPreviewUrl("");
  }, [previewImageSrc]);

  const basePrice = selectedFrame === "frame" ? sizeMeta.frame : sizeMeta.noFrame;
  const totalPrice = basePrice + paperMeta.add;
  const totalUsdPrice = toUsdFromInr(totalPrice);
  const totalLocalEquivalent = toInrFromUsd(totalUsdPrice);
  const digitalLocalEquivalent = toInrFromUsd(DIGITAL_DOWNLOAD_USD);
  const activeDisplayPrice = isDigitalMode ? DIGITAL_DOWNLOAD_USD : totalUsdPrice;
  const activeLocalEquivalent = isDigitalMode ? digitalLocalEquivalent : totalLocalEquivalent;
  const frameLabel = selectedFrame === "frame" ? "With frame" : "No frame";
  const orderReference = useMemo(
    () => `ATP-PRINT-${isCustomUpload ? "CUSTOM" : selectedProduct.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-").slice(0, 14)}-${selectedSize.toUpperCase()}-${selectedFrame === "frame" ? "F" : "NF"}`,
    [isCustomUpload, selectedFrame, selectedProduct.slug, selectedSize]
  );
  const whatsappUrl = useMemo(() => {
    const message = [
      `Hi AheadTerra, I want to order a print.`,
      `Order option: ${isDigitalMode ? "Digital download" : "Print copy"}`,
      `Theme: ${selectedTheme}`,
      !isCustomUpload ? `Selected print: ${selectedProduct.name}` : null,
      isDigitalMode ? `Delivery: email digital file` : `Size: ${sizeMeta.label}`,
      isDigitalMode && customerDetails.email ? `Digital delivery email: ${customerDetails.email}` : null,
      isDigitalMode ? null : `Frame: ${frameLabel}`,
      isDigitalMode ? null : `Paper: ${paperMeta.label}`,
      isDigitalMode ? null : `Shipping destination: ${shippingRegion.label}`,
      isDigitalMode ? null : `Shipping method: ${shippingMethod.label}`,
      isDigitalMode ? null : `Estimated shipping extra: ${formatUsdRange(selectedShippingRange)} (${formatInrRange(selectedShippingRange)})`,
      customName ? `Name: ${customName}` : null,
      !isDigitalMode && customerDetails.name ? `Customer name: ${customerDetails.name}` : null,
      !isDigitalMode && customerDetails.phone ? `Phone: ${customerDetails.phone}` : null,
      !isDigitalMode && customerDetails.email ? `Email: ${customerDetails.email}` : null,
      !isDigitalMode && customerDetails.country ? `Country/region: ${customerDetails.country}` : null,
      !isDigitalMode && customerDetails.city ? `City: ${customerDetails.city}` : null,
      !isDigitalMode && customerDetails.postalCode ? `Postal code: ${customerDetails.postalCode}` : null,
      !isDigitalMode && customerDetails.address ? `Address: ${customerDetails.address}` : null,
      isCustomUpload && previewUrl ? `Custom upload: yes` : null,
      `Estimated price: $${activeDisplayPrice} (~₹${activeLocalEquivalent} local equivalent)`,
    ]
      .filter(Boolean)
      .join("\n");
    return `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;
  }, [activeDisplayPrice, activeLocalEquivalent, customName, customerDetails.address, customerDetails.city, customerDetails.country, customerDetails.email, customerDetails.name, customerDetails.phone, customerDetails.postalCode, frameLabel, isCustomUpload, isDigitalMode, paperMeta.label, previewUrl, selectedProduct.name, selectedShippingRange, selectedTheme, shippingMethod.label, shippingRegion.label, sizeMeta.label]);

  const paymentProofUrl = useMemo(() => {
    const message = [
      `Hi AheadTerra, I have completed payment for a custom print order.`,
      `Order option: ${isDigitalMode ? "Digital download" : "Print copy"}`,
      `Theme: ${selectedTheme}`,
      !isCustomUpload ? `Selected print: ${selectedProduct.name}` : null,
      isDigitalMode ? `Delivery: email digital file` : `Size: ${sizeMeta.label}`,
      isDigitalMode && customerDetails.email ? `Digital delivery email: ${customerDetails.email}` : null,
      isDigitalMode ? null : `Frame: ${frameLabel}`,
      isDigitalMode ? null : `Paper: ${paperMeta.label}`,
      isDigitalMode ? null : `Shipping destination: ${shippingRegion.label}`,
      isDigitalMode ? null : `Shipping method: ${shippingMethod.label}`,
      isDigitalMode ? null : `Estimated shipping extra: ${formatUsdRange(selectedShippingRange)} (${formatInrRange(selectedShippingRange)})`,
      customName ? `Name/note: ${customName}` : null,
      !isDigitalMode && customerDetails.name ? `Customer name: ${customerDetails.name}` : null,
      !isDigitalMode && customerDetails.phone ? `Phone: ${customerDetails.phone}` : null,
      !isDigitalMode && customerDetails.email ? `Email: ${customerDetails.email}` : null,
      !isDigitalMode && customerDetails.country ? `Country/region: ${customerDetails.country}` : null,
      !isDigitalMode && customerDetails.city ? `City: ${customerDetails.city}` : null,
      !isDigitalMode && customerDetails.postalCode ? `Postal code: ${customerDetails.postalCode}` : null,
      !isDigitalMode && customerDetails.address ? `Address: ${customerDetails.address}` : null,
      isCustomUpload && previewUrl ? `Custom upload: yes` : null,
      `Paid amount: $${activeDisplayPrice} (~₹${activeLocalEquivalent} local equivalent)`,
      `Please verify payment and confirm print details.`,
    ]
      .filter(Boolean)
      .join("\n");
    return `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;
  }, [activeDisplayPrice, activeLocalEquivalent, customName, customerDetails.address, customerDetails.city, customerDetails.country, customerDetails.email, customerDetails.name, customerDetails.phone, customerDetails.postalCode, frameLabel, isCustomUpload, isDigitalMode, paperMeta.label, previewUrl, selectedProduct.name, selectedShippingRange, selectedTheme, shippingMethod.label, shippingRegion.label, sizeMeta.label]);

  const checkoutUrl = useMemo(() => {
    const params = new URLSearchParams({
      amount: String(totalUsdPrice),
      ref: orderReference,
      source: "print_store_builder",
      title: `Terra Print Studio ${isCustomUpload ? "custom upload" : selectedProduct.name} (${frameLabel})`,
      display: `$${totalUsdPrice} (~₹${totalLocalEquivalent} local equivalent)`,
      currency: "USD",
      next: paymentProofUrl,
    });
    return `/pay/checkout?${params.toString()}`;
  }, [frameLabel, isCustomUpload, orderReference, paymentProofUrl, selectedProduct.name, totalLocalEquivalent, totalUsdPrice]);

  const digitalCheckoutUrl = useMemo(() => {
    const params = new URLSearchParams({
      amount: String(DIGITAL_DOWNLOAD_USD),
      ref: `${orderReference}-DIGITAL`,
      source: "print_store_digital_download",
      title: `${isCustomUpload ? "Custom uploaded print" : selectedProduct.name} (Digital download)`,
      display: `$${DIGITAL_DOWNLOAD_USD} (~₹${digitalLocalEquivalent} local equivalent)`,
      currency: "USD",
      next: paymentProofUrl,
    });
    return `/pay/checkout?${params.toString()}`;
  }, [digitalLocalEquivalent, isCustomUpload, orderReference, paymentProofUrl, selectedProduct.name]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (fulfillmentMode === "digital_download" && selectedProductSlug === "custom") {
      setSelectedProductSlug(products[0].slug);
    }
  }, [fulfillmentMode, selectedProductSlug]);

  const handleUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setFileName(file.name);
  };

  const handleCustomerDetailChange = (field) => (event) => {
    setCustomerDetails((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleAutoFillLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setLocationStatusType("error");
      setLocationStatus("Auto location is not available in this browser.");
      return;
    }

    setLocationStatusType("loading");
    setLocationStatus("Finding city and country...");

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=en`);
          const data = await response.json();
          const country = data.countryName || data.principalSubdivision || "";
          const city = data.city || data.locality || data.principalSubdivision || "";

          if (!country && !city) throw new Error("Location details not found");

          setCustomerDetails((current) => ({
            ...current,
            country: country || current.country,
            city: city || current.city,
          }));
          setLocationStatusType("success");
          setLocationStatus("City and country added. Please check before ordering.");
        } catch {
          setLocationStatusType("error");
          setLocationStatus("Could not auto-fill location. Please enter city and country manually.");
        }
      },
      () => {
        setLocationStatusType("error");
        setLocationStatus("Location permission was not allowed. Please enter city and country manually.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  };

  const handleCheckoutClick = async (event, fulfillmentType = "physical_print") => {
    event.preventDefault();
    setOrderSubmitStatus("submitting");
    setOrderSubmitError("");
    const isDigitalDownload = fulfillmentType === "digital_download";
    const activeCheckoutUrl = isDigitalDownload ? digitalCheckoutUrl : checkoutUrl;
    const activePriceUsd = isDigitalDownload ? DIGITAL_DOWNLOAD_USD : totalUsdPrice;
    const activeLocalEquivalent = isDigitalDownload ? digitalLocalEquivalent : totalLocalEquivalent;
    const activeReference = isDigitalDownload ? `${orderReference}-DIGITAL` : orderReference;

    try {
      const response = await fetch(`${API}/api/print-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceId: activeReference,
          fulfillmentType,
          source: isDigitalDownload ? "print_store_digital_download" : "print_store_builder",
          productSlug: isCustomUpload ? "custom-builder" : selectedProduct.slug,
          productName: isCustomUpload ? "Terra Print Studio Custom Print" : selectedProduct.name,
          theme: selectedTheme,
          size: isDigitalDownload ? "Digital file" : sizeMeta.label,
          frame: isDigitalDownload ? "No frame - digital download" : frameLabel,
          paper: isDigitalDownload ? "Digital download" : paperMeta.label,
          customNote: customName,
          customImageStatus: isCustomUpload ? (previewUrl ? `Uploaded in browser: ${fileName}` : "Custom upload not selected before checkout") : `Catalog image selected: ${selectedProduct.image}`,
          digitalDeliveryEmail: customerDetails.email,
          printPriceUsd: activePriceUsd,
          printPriceInrEquivalent: activeLocalEquivalent,
          shippingRegion: isDigitalDownload ? "Digital delivery" : shippingRegion.label,
          shippingMethod: isDigitalDownload ? "Email / WhatsApp digital delivery" : shippingMethod.label,
          shippingEstimateUsd: isDigitalDownload ? "$0.00" : formatUsdRange(selectedShippingRange),
          shippingEstimateInr: isDigitalDownload ? "~₹0" : formatInrRange(selectedShippingRange),
          shippingDelivery: isDigitalDownload ? "After approval and payment confirmation" : shippingEstimate.delivery,
          customer: customerDetails,
          checkoutUrl: typeof window !== "undefined" ? new URL(activeCheckoutUrl, window.location.origin).toString() : activeCheckoutUrl,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || "Please complete shipping details before payment.");
      }

      const nextUrl = new URL(activeCheckoutUrl, window.location.origin);
      nextUrl.searchParams.set("printOrderId", data.orderId || "");
      window.location.assign(`${nextUrl.pathname}${nextUrl.search}`);
    } catch (error) {
      setOrderSubmitStatus("error");
      setOrderSubmitError(error?.message || "Could not save order details. Please try again.");
    }
  };

  const heroContent = websiteContent?.hero || null;
  const featuredContent = websiteContent?.featuredPrint || null;
  const catalogContent = websiteContent?.productCatalog || null;
  const pricingContent = websiteContent?.pricing || null;
  const orderProcessContent = websiteContent?.orderProcess || null;
  const zodiacContent = websiteContent?.zodiacRoseMapping || null;
  const featuredCmsImageUrl = featuredContent
    ? getWebsiteContentImage(featuredContent, "")
    : "";

  const printCatalogProducts = resolveCmsPrintCatalog(products, catalogContent);
  const heroChips = heroContent?.items?.length
    ? [...heroContent.items].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).map((item) => item.label).filter(Boolean)
    : ["Photo frames", "Vehicle windshield banners", "Devotional prints", "Floral collections"];
  const orderSteps = orderProcessContent?.items?.length
    ? [...orderProcessContent.items].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).map((item) => item.text || item.label).filter(Boolean)
    : [
        "Choose digital download or print copy, then select a catalog print or upload your image.",
        isDigitalMode ? "Provide name, phone, and email for digital delivery." : "Provide delivery country/region, city, postal code, phone number, and preferred shipping method.",
        "We confirm artwork, final size, print price, and shipping or pickup charges before production.",
        "After payment by PayPal/Razorpay or WhatsApp confirmation, printing starts.",
        "Standard shipping is charged extra as per address, package size, and courier rate; local pickup can be arranged where available.",
        "Dispatch details and tracking are shared after packing. Custom prints are made to order.",
      ];

  return (
    <main className="print-store-page">
      <section className="hero" data-cms-section="hero">
        <div className="hero-copy">
          <div className="print-share-slot">
            <RowShareMenu
              url="https://aheadterra.com/print"
              title="Terra Print Studio - photo frames, wall prints, and vehicle windshield banners"
              description="Shop protected previews for photo frames, gift posters, devotional wall prints, rose artwork, and custom car or truck windshield banners."
              image="/images/terraprintstudio1-social.jpg"
            />
          </div>
          <p className="eyebrow">Terra Print Studio by Terra Enterprises</p>
          <h1 data-cms-field="title">{heroContent?.title || "Browse photo frames, wall prints, gift posters, and vehicle windshield banners."}</h1>
          <p className="lead" data-cms-field="subtitle">
            {heroContent?.subtitle || "Browse ready-made catalog designs or upload your own image. Choose frame / no frame, photo paper or PP vinyl, and order custom wall prints, gift posters, or car and truck windshield banners for pickup or delivery."}
          </p>
          <div className="hero-chips">
            {heroChips.map((chip) => <span key={chip}>{chip}</span>)}
          </div>
          <div className="hero-actions">
            <a data-cms-field="cta-href" href={heroContent?.ctaHref || "#catalog"} target={heroContent?.ctaExternal ? "_blank" : undefined} rel={heroContent?.ctaExternal ? "noreferrer" : undefined}>{heroContent?.ctaLabel || "Browse catalog"}</a>
            <a href={whatsappUrl} target="_blank" rel="noreferrer">Order on WhatsApp</a>
          </div>
        </div>
        <div className="hero-panel">
          <div className="hero-card hero-card-primary" data-cms-section="featured-print">
            {featuredCmsImageUrl ? (
              <img
                data-cms-field="image"
                data-cms-image="1"
                src={featuredCmsImageUrl}
                alt={featuredContent?.imageAltOverride || featuredContent?.image?.altText || featuredContent?.title || "Featured print"}
                style={{ width: "100%", maxHeight: 150, objectFit: featuredContent?.objectFit || "cover", borderRadius: 12, marginBottom: 10 }}
              />
            ) : null}
            <p>Featured print</p>
            <h2 data-cms-field="title">{featuredContent?.title || "Aapki Yaad Photo Frame Studio"}</h2>
            <span data-cms-field="subtitle">{featuredContent?.subtitle || "Family, baby, wedding, pet, and gift photo prints with premium frame options."}</span>
          </div>
          <div className="hero-card hero-card-secondary">
            <p>Theme</p>
            <h2>Custom Windshield Banners</h2>
            <span>Car and truck windshield artwork with Hindi text, rose designs, and business branding.</span>
          </div>
        </div>
      </section>

      <section className="catalog-section" data-cms-section="product-catalog">
        <div className="builder-head">
          <div>
            <p className="section-kicker">Catalog</p>
            <h2 data-cms-field="title">{catalogContent?.title || "Ready-made print products"}</h2>
          </div>
          <p data-cms-field="subtitle">{catalogContent?.subtitle || "Browse the starter catalog before customizing size, frame, and paper."}</p>
        </div>
        <div className="catalog-grid">
          {printCatalogProducts.map((product) => (
            <article key={product.slug} className="catalog-card">
              <div>
                <div
                  className="catalog-photo-wrap"
                  role="img"
                  aria-label={product.imageAlt}
                  style={{
                    backgroundImage: `url(${product.cmsMediaImageUrl || product.cmsImageUrl || (product.slug === "ganesha-blessing-print" && ganeshaCmsImageUrl ? ganeshaCmsImageUrl : product.image)})`,
                  }}
                >
                  <div className="catalog-watermark" aria-hidden="true">
                    <strong>AHEADTERRA</strong>
                  </div>
                </div>
                <p>{product.theme}</p>
                <h3>{product.cmsName || product.name}</h3>
                <span>{product.cmsDescription || product.description}</span>
                <div className="catalog-card-actions">
                  <Link href={product.cmsPreviewHref || `/print/${product.slug}`} className="catalog-preview-link" aria-label={`Open ${product.cmsName || product.name} preview`}>
                    View protected preview
                  </Link>
                  {product.amazonUrl ? (
                    <a href={product.amazonUrl} target="_blank" rel="noreferrer" className="catalog-amazon-link">
                      Buy on Amazon
                    </a>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="builder" id="catalog">
        <div className="builder-head">
          <div>
            <p className="section-kicker">Step 1</p>
            <h2>Choose a print, select size, and customize the finish</h2>
          </div>
          <p>
            Sizes: A5 (8 x 6), A5 Large (8 x 7), A4, A3, 24 x 12, 24 x 24, 24 x 36, 24 x 48.
          </p>
        </div>

        <div className="builder-grid">
          <div className="control-panel">
            <div className="mode-switch" role="radiogroup" aria-label="Choose digital download or print copy">
              <button type="button" role="radio" aria-checked={isDigitalMode} className={isDigitalMode ? "active" : ""} onClick={() => setFulfillmentMode("digital_download")}>
                <strong>Digital download</strong>
                <span>$5</span>
              </button>
              <button type="button" role="radio" aria-checked={!isDigitalMode} className={!isDigitalMode ? "active" : ""} onClick={() => setFulfillmentMode("physical_print")}>
                <strong>Print copy</strong>
                <span>from $6</span>
              </button>
            </div>

            <label>
              Choose print
              <select value={selectedProductSlug} onChange={(event) => {
                setSelectedProductSlug(event.target.value);
                setIsAmazonCheckout(false);
              }}>
                <optgroup label="Ready-made designs">
                  {products.map((product) => (
                    <option key={product.slug} value={product.slug}>{product.name}</option>
                  ))}
                </optgroup>
                {isDigitalMode ? null : <option value="custom">Upload my own photo</option>}
              </select>
            </label>

            {isCustomUpload ? (
              <label>
                Upload your image
                <input type="file" accept="image/*" onChange={handleUpload} />
              </label>
            ) : null}

            {hasAmazonOffer ? (
              <div className="amazon-product-notice">
                <strong>Available on Amazon.in</strong>
                <p>This sticker is sold on Amazon with fast delivery, easy returns, and secure payments.</p>
                <a href={selectedProduct.amazonUrl} target="_blank" rel="noreferrer" className="amazon-inline-link">
                  Buy on Amazon
                </a>
              </div>
            ) : null}

            {isDigitalMode ? null : (
              <>
                <label>
                  Size
                  <select value={selectedSize} onChange={(event) => setSelectedSize(event.target.value)}>
                    {sizes.map((size) => (
                      <option key={size.id} value={size.id}>
                        {size.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Frame option
                  <select value={selectedFrame} onChange={(event) => setSelectedFrame(event.target.value)}>
                    <option value="no-frame">No frame</option>
                    <option value="frame">With frame</option>
                  </select>
                </label>

                <label>
                  Paper type
                  <select value={selectedPaper} onChange={(event) => setSelectedPaper(event.target.value)}>
                    {paperTypes.map((paper) => (
                      <option key={paper.id} value={paper.id}>
                        {paper.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Shipping destination
                  <select value={selectedShippingRegion} onChange={(event) => setSelectedShippingRegion(event.target.value)}>
                    {shippingRegions.map((region) => (
                      <option key={region.id} value={region.id}>{region.label}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Shipping method
                  <select value={selectedShippingMethod} onChange={(event) => setSelectedShippingMethod(event.target.value)}>
                    {shippingMethods.map((method) => (
                      <option key={method.id} value={method.id}>{method.label}</option>
                    ))}
                  </select>
                </label>
              </>
            )}

            <label>
              Your name or note
              <input
                type="text"
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
                placeholder="Optional: Gift note or name"
              />
            </label>

            <div className="shipping-details-form">
              <strong>{isDigitalMode ? "Digital delivery and contact details" : "Shipping and contact details"}</strong>
              <label>
                Full name
                <input type="text" value={customerDetails.name} onChange={handleCustomerDetailChange("name")} placeholder="Name for invoice and delivery" />
              </label>
              <label>
                WhatsApp / phone
                <input type="text" value={customerDetails.phone} onChange={handleCustomerDetailChange("phone")} placeholder="Include country code" />
              </label>
              <label>
                Email
                <input type="email" value={customerDetails.email} onChange={handleCustomerDetailChange("email")} placeholder={isDigitalMode ? "Required for digital file delivery" : "Optional, for receipt"} />
              </label>
              {isDigitalMode ? null : (
                <>
                  <div className="auto-location-row">
                    <button type="button" onClick={handleAutoFillLocation} disabled={locationStatusType === "loading"}>
                      {locationStatusType === "loading" ? "Finding location..." : "Auto-fill city/country"}
                    </button>
                    {locationStatus ? <span className={locationStatusType}>{locationStatus}</span> : null}
                  </div>
                  <label>
                    Country / region
                    <input type="text" value={customerDetails.country} onChange={handleCustomerDetailChange("country")} placeholder="India, USA, UAE, etc." />
                  </label>
                  <label>
                    City
                    <input type="text" value={customerDetails.city} onChange={handleCustomerDetailChange("city")} placeholder="Delivery city" />
                  </label>
                  <label>
                    Postal code
                    <input type="text" value={customerDetails.postalCode} onChange={handleCustomerDetailChange("postalCode")} placeholder="PIN / ZIP / postal code" />
                  </label>
                  <label className="full-row">
                    Full shipping address
                    <textarea value={customerDetails.address} onChange={handleCustomerDetailChange("address")} placeholder="House/flat, street, area, landmark" rows={3} />
                  </label>
                </>
              )}
            </div>

            {isDigitalMode ? (
              <div className="download-box">
                <p>Digital download</p>
                <h3 data-cms-text-source="dynamic">${DIGITAL_DOWNLOAD_USD}</h3>
                <span>~₹{digitalLocalEquivalent} local equivalent • No shipping • Final file delivered after approval and payment confirmation</span>
              </div>
            ) : (
              <>
                <div className="price-box" data-cms-section="pricing">
                  <p data-cms-field="title">{pricingContent?.title || "Print copy estimate"}</p>
                  <h3 data-cms-text-source="dynamic">${totalUsdPrice}</h3>
                  <span>
                    {pricingContent?.subtitle ? `${pricingContent.subtitle} • ` : ""}Physical prints start at $6 • ~₹{totalLocalEquivalent} local equivalent • {selectedFrame === "frame" ? "With frame" : "No frame"} • {paperMeta.label} • Print price only,
                    standard shipping or pickup charges are confirmed separately before dispatch
                  </span>
                </div>

                <div className="shipping-box">
                  <p>Estimated shipping extra</p>
                  <h3 data-cms-text-source="dynamic">{formatUsdRange(selectedShippingRange)}</h3>
                  <span>{formatInrRange(selectedShippingRange)} local equivalent • {shippingMethod.label} • {shippingEstimate.delivery}</span>
                  <small>Conversion used for shipping estimate: $1 = ₹{shippingUsdToInrRate.toFixed(2)}</small>
                  <small>No frame: {formatUsdRange(shippingEstimate.noFrame)} ({formatInrRange(shippingEstimate.noFrame)}) • Light frame: {formatUsdRange(shippingEstimate.frame)} ({formatInrRange(shippingEstimate.frame)})</small>
                  {shippingRegion.note ? <small>{shippingRegion.note}</small> : null}
                </div>
              </>
            )}

            {isAmazonProduct ? (
              <div className="amazon-price-info">
                <p>Available on Amazon</p>
                <h3>Starts from $5</h3>
                <span>Fast delivery, easy returns, and secure payments with Amazon.in</span>
              </div>
            ) : null}

            <div className="order-guide" data-cms-section="order-process">
              <strong data-cms-field="title">{orderProcessContent?.title || "How print orders work"}</strong>
              <ol>
                {orderSteps.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="action-row">
              <a href={whatsappUrl} target="_blank" rel="noreferrer">
                Order on WhatsApp
              </a>
              <button type="button" onClick={(event) => handleCheckoutClick(event, fulfillmentMode)} disabled={orderSubmitStatus === "submitting"}>
                {orderSubmitStatus === "submitting" ? "Saving details..." : isDigitalMode ? "Pay $5 for digital download" : "Pay for print copy"}
              </button>
              {hasAmazonOffer ? (
                <a href={selectedProduct.amazonUrl} target="_blank" rel="noreferrer" className="amazon-inline-link">
                  Buy on Amazon
                </a>
              ) : null}
              <a href="https://aheadterra.com/printing-services">More printing services</a>
            </div>
            {orderSubmitError ? <div className="order-error">{orderSubmitError}</div> : null}
          </div>

          <div className="preview-panel">
            <div className="preview-frame">
              {failedPreviewUrl === previewImageSrc && previewImageSrc ? (
                <div className="placeholder" role="alert">The product image could not be loaded. Please try refreshing this page.</div>
              ) : previewImageSrc ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewImageSrc} alt={isCustomUpload ? "Uploaded preview" : selectedProduct.imageAlt} data-cms-image="1" onError={() => setFailedPreviewUrl(previewImageSrc)} />
                  {isCustomUpload ? null : (
                    <div className="preview-watermark" aria-hidden="true">
                      <strong>AHEADTERRA</strong>
                      <span>aheadterra.com</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="placeholder">
                  <strong>Upload preview</strong>
                  <span>Watermark preview can be shown here before print approval.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="zodiac-section" data-cms-section="zodiac-rose-mapping">
        <div className="builder-head">
          <div>
            <p className="section-kicker">Rose zodiac theme</p>
            <h2 data-cms-field="title">{zodiacContent?.title || "Rose color mapping for all zodiac signs"}</h2>
          </div>
          <p data-cms-field="subtitle">{zodiacContent?.subtitle || "Use this as a ready-made catalog for astrology wall prints."}</p>
        </div>
        <div className="zodiac-grid">
          {(zodiacContent?.items?.length ? [...zodiacContent.items].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).map((item) => [item.label, item.text]) : zodiacRoseMap).map(([sign, rose]) => (
            <div key={sign} className="zodiac-card">
              <strong>{sign}</strong>
              <span>{rose}</span>
            </div>
          ))}
        </div>
      </section>

      <style>{`
        .print-store-page {
          min-height: 100vh;
          padding: 24px;
          background: radial-gradient(circle at top, #fff4f6 0, #f8fafc 38%, #eef2ff 100%);
          color: #0f172a;
        }
        .hero, .catalog-section, .builder, .zodiac-section {
          max-width: 1200px;
          margin: 0 auto 24px;
          background: rgba(255,255,255,0.92);
          border: 1px solid #e2e8f0;
          border-radius: 24px;
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
          overflow: hidden;
        }
        .hero {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 20px;
          padding: 24px;
        }
        .hero-copy {
          position: relative;
          padding-top: 42px;
        }
        .print-share-slot {
          position: absolute;
          top: 0;
          right: 0;
          width: 160px;
          min-height: 36px;
        }
        .hero-copy h1, .builder-head h2 {
          margin: 0;
          font-size: clamp(30px, 4vw, 52px);
          line-height: 1.05;
        }
        .hero-copy .lead, .builder-head p {
          color: #475569;
          line-height: 1.7;
          margin: 12px 0 0;
        }
        .eyebrow, .section-kicker {
          margin: 0 0 10px;
          color: #b91c1c;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          font-size: 12px;
        }
        .hero-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 16px;
        }
        .hero-chips span {
          padding: 8px 12px;
          border-radius: 999px;
          background: #fff7ed;
          border: 1px solid #fed7aa;
          color: #9a3412;
          font-weight: 700;
          font-size: 13px;
        }
        .hero-actions, .action-row {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 18px;
        }
        .hero-actions a, .action-row a, .action-row button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          border-radius: 12px;
          text-decoration: none;
          font-weight: 800;
          color: #fff;
          background: linear-gradient(135deg, #0f766e 0%, #7c3aed 100%);
          box-shadow: 0 10px 20px rgba(15, 118, 110, 0.2);
          border: 0;
          cursor: pointer;
        }
        .action-row button:disabled { opacity: 0.72; cursor: wait; }
        .action-row a:last-child {
          background: #fff;
          color: #0f172a;
          border: 1px solid #cbd5e1;
          box-shadow: none;
        }
        .hero-panel {
          display: grid;
          gap: 14px;
        }
        .hero-card {
          min-height: 160px;
          padding: 20px;
          border-radius: 20px;
          color: #fff;
          display: grid;
          align-content: end;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(7, 89, 133, 0.92));
        }
        .hero-card-secondary {
          background: linear-gradient(135deg, rgba(127, 29, 29, 0.95), rgba(190, 24, 93, 0.92));
        }
        .hero-card p { margin: 0 0 4px; opacity: 0.82; text-transform: uppercase; font-size: 12px; letter-spacing: 0.1em; }
        .hero-card h2 { margin: 0; font-size: 28px; }
        .hero-card span { margin-top: 8px; display: block; max-width: 32ch; line-height: 1.5; }
        .builder, .catalog-section, .zodiac-section { padding: 20px 24px 24px; }
        .builder-head {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          align-items: end;
          margin-bottom: 16px;
        }
        .builder-head p { margin: 0; max-width: 42ch; }
        .builder-grid {
          display: grid;
          grid-template-columns: 0.95fr 1.05fr;
          gap: 18px;
        }
        .control-panel, .preview-panel {
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 18px;
          padding: 16px;
        }
        .control-panel {
          display: grid;
          gap: 12px;
        }
        .mode-switch {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 6px;
          padding: 6px;
          border-radius: 16px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
        }
        .mode-switch button {
          display: grid;
          gap: 2px;
          justify-items: center;
          padding: 11px 10px;
          border-radius: 12px;
          border: 1px solid transparent;
          background: transparent;
          color: #475569;
          cursor: pointer;
          text-align: center;
        }
        .mode-switch button.active {
          background: #0f172a;
          color: #fff;
          border-color: #0f172a;
          box-shadow: 0 8px 18px rgba(15, 23, 42, 0.18);
        }
        .mode-switch strong {
          font-size: 13px;
          line-height: 1.2;
        }
        .mode-switch span {
          font-size: 12px;
          font-weight: 900;
          opacity: 0.82;
        }
        .control-panel label {
          display: grid;
          gap: 8px;
          font-size: 14px;
          font-weight: 700;
          color: #0f172a;
        }
        .control-panel select,
        .control-panel input,
        .control-panel textarea {
          width: 100%;
          padding: 12px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          color: #0f172a;
        }
        .amazon-product-notice {
          display: grid;
          gap: 8px;
          padding: 14px;
          border-radius: 16px;
          border: 2px solid #1e40af;
          background: linear-gradient(135deg, #eff6ff, #f0f9ff);
          color: #1e3a8a;
        }
        .amazon-product-notice strong {
          color: #1e40af;
          font-size: 14px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .amazon-product-notice p {
          margin: 0;
          font-size: 13px;
          line-height: 1.5;
          color: #1e3a8a;
        }
        .amazon-price-info {
          border-radius: 16px;
          padding: 14px;
          background: linear-gradient(135deg, #eff6ff, #f0f9ff);
          border: 1px solid #bfdbfe;
        }
        .amazon-price-info p { margin: 0 0 4px; color: #0c4a6e; font-size: 13px; }
        .amazon-price-info h3 { margin: 0; font-size: 28px; color: #0f172a; }
        .amazon-price-info span { display: block; margin-top: 6px; color: #0c4a6e; font-size: 13px; line-height: 1.5; }
        .shipping-details-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          padding: 14px;
          border-radius: 16px;
          border: 1px solid #c7d2fe;
          background: #eef2ff;
        }
        .shipping-details-form strong,
        .shipping-details-form .full-row {
          grid-column: 1 / -1;
        }
        .shipping-details-form strong {
          color: #3730a3;
          font-size: 14px;
        }
        .auto-location-row {
          grid-column: 1 / -1;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
        }
        .auto-location-row button {
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid #0f766e;
          background: #fff;
          color: #0f766e;
          font-weight: 900;
          cursor: pointer;
        }
        .auto-location-row button:disabled {
          opacity: 0.68;
          cursor: wait;
        }
        .auto-location-row span {
          color: #475569;
          font-size: 12px;
          font-weight: 800;
          line-height: 1.4;
        }
        .auto-location-row span.success { color: #166534; }
        .auto-location-row span.error { color: #991b1b; }
        .order-error {
          border: 1px solid #fecaca;
          background: #fef2f2;
          color: #991b1b;
          border-radius: 12px;
          padding: 10px 12px;
          font-size: 13px;
          font-weight: 800;
        }
        .price-box {
          border-radius: 16px;
          padding: 14px;
          background: linear-gradient(135deg, #eff6ff, #fff7ed);
          border: 1px solid #bfdbfe;
        }
        .price-box p { margin: 0 0 4px; color: #334155; font-size: 13px; }
        .price-box h3 { margin: 0; font-size: 30px; color: #0f172a; }
        .price-box span { display: block; margin-top: 6px; color: #475569; font-size: 13px; line-height: 1.5; }
        .download-box {
          border-radius: 16px;
          padding: 14px;
          background: linear-gradient(135deg, #fefce8, #eff6ff);
          border: 1px solid #fde68a;
        }
        .download-box p { margin: 0 0 4px; color: #854d0e; font-size: 13px; }
        .download-box h3 { margin: 0; font-size: 28px; color: #0f172a; }
        .download-box span { display: block; margin-top: 6px; color: #475569; font-size: 13px; line-height: 1.5; }
        .shipping-box {
          border-radius: 16px;
          padding: 14px;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
        }
        .shipping-box p { margin: 0 0 4px; color: #334155; font-size: 13px; }
        .shipping-box h3 { margin: 0; font-size: 24px; color: #0f172a; }
        .shipping-box span,
        .shipping-box small { display: block; margin-top: 6px; color: #475569; font-size: 13px; line-height: 1.5; }
        .order-guide {
          border: 1px solid #bbf7d0;
          background: #f0fdf4;
          border-radius: 16px;
          padding: 14px;
          color: #14532d;
        }
        .order-guide strong {
          display: block;
          margin-bottom: 8px;
          color: #166534;
          font-size: 14px;
        }
        .order-guide ol {
          margin: 0;
          padding-left: 20px;
          display: grid;
          gap: 6px;
        }
        .order-guide li {
          color: #166534;
          font-size: 13px;
          line-height: 1.5;
        }
        .preview-frame {
          position: relative;
          min-height: 320px;
          border-radius: 16px;
          overflow: hidden;
          border: 1px dashed #cbd5e1;
          background: linear-gradient(135deg, #0f172a, #111827);
          display: grid;
          place-items: center;
        }
        .preview-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .preview-watermark {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          pointer-events: none;
          background: linear-gradient(180deg, rgba(15, 23, 42, 0.04), rgba(15, 23, 42, 0.22));
        }
        .preview-watermark strong {
          color: rgba(255,255,255,0.72);
          font-size: clamp(34px, 7vw, 78px);
          font-weight: 950;
          letter-spacing: 0.12em;
          text-shadow: 0 3px 14px rgba(0, 0, 0, 0.5);
          transform: rotate(-15deg);
        }
        .preview-watermark span {
          position: absolute;
          right: 16px;
          bottom: 14px;
          padding: 7px 10px;
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.72);
          color: #fff;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .placeholder {
          padding: 20px;
          text-align: center;
          color: #e2e8f0;
        }
        .placeholder strong { display: block; font-size: 20px; margin-bottom: 8px; }
        .catalog-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 12px;
        }
        .catalog-card {
          display: grid;
          gap: 12px;
          align-items: start;
          padding: 12px;
          border-radius: 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
        }
        .catalog-photo-wrap {
          position: relative;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid #e2e8f0;
          background: #fff;
          background-position: center;
          background-repeat: no-repeat;
          background-size: cover;
          aspect-ratio: 4 / 3;
          margin-bottom: 10px;
        }
        .catalog-watermark {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          pointer-events: none;
          background: linear-gradient(180deg, rgba(15, 23, 42, 0.06) 0%, rgba(15, 23, 42, 0.24) 100%);
        }
        .catalog-watermark strong {
          position: absolute;
          color: rgba(255,255,255,0.58);
          text-shadow: 0 2px 8px rgba(0, 0, 0, 0.42);
          transform: rotate(-16deg);
          text-transform: uppercase;
          text-align: center;
          font-size: clamp(14px, 2.1vw, 22px);
          font-weight: 950;
          letter-spacing: 0.14em;
        }
        .catalog-card p {
          margin: 0 0 4px;
          color: #b91c1c;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .catalog-card h3 {
          margin: 0 0 4px;
          font-size: 18px;
          color: #0f172a;
        }
        .catalog-card span {
          color: #475569;
          font-size: 13px;
          line-height: 1.5;
        }
        .catalog-card-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 10px;
        }
        .catalog-list {
          margin-top: 14px;
          display: grid;
          gap: 10px;
        }
        .product-card {
          display: grid;
          grid-template-columns: 10px 1fr;
          gap: 12px;
          align-items: start;
          padding: 12px;
          border-radius: 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
        }
        .product-swatch {
          display: none;
        }
        .product-card p { margin: 0 0 4px; color: #b91c1c; font-size: 12px; font-weight: 700; text-transform: uppercase; }
        .product-card h3 { margin: 0 0 4px; font-size: 18px; color: #0f172a; }
        .product-card span { color: #475569; font-size: 13px; line-height: 1.5; }
        .catalog-preview-link,
        .catalog-amazon-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 9px 12px;
          border-radius: 10px;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          text-decoration: none;
          transition: opacity 0.2s ease;
        }
        .catalog-preview-link {
          color: #7c3aed;
          background: #f5f3ff;
        }
        .catalog-amazon-link {
          color: #0f172a;
          background: #eff6ff;
          border: 1px solid #bfdbfe;
        }
        .catalog-preview-link:hover,
        .catalog-amazon-link:hover {
          opacity: 0.9;
        }
        .zodiac-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
        }
        .zodiac-card {
          padding: 14px;
          border-radius: 16px;
          background: linear-gradient(135deg, #fff, #fff7ed);
          border: 1px solid #fed7aa;
        }
        .zodiac-card strong { display: block; color: #0f172a; margin-bottom: 6px; }
        .zodiac-card span { color: #7c2d12; line-height: 1.5; }
        @media (max-width: 900px) {
          .hero, .builder-grid, .builder-head { grid-template-columns: 1fr; }
          .hero { grid-template-columns: 1fr; }
        }
        @media (max-width: 640px) {
          .print-store-page { padding: 14px; }
          .hero, .builder, .zodiac-section { padding: 16px; }
          .hero-copy { padding-top: 48px; }
          .hero-card h2 { font-size: 22px; }
        }
      `}</style>
    </main>
  );
}