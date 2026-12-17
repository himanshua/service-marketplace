"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { RowShareMenu } from "../components/RowShareMenu";
import { paperTypes, shippingMethods, shippingRegions, shippingUsdToInrRate, sizes } from "./printData";
import { getWebsiteContentImage, resolvePrintDetailImage } from "../../lib/websiteContent";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const USD_TO_INR_RATE = 95;
const DIGITAL_DOWNLOAD_USD = 5;
const MIN_PRINT_USD = 6;

function getSizeMeta(sizeId) {
  return sizes.find((item) => item.id === sizeId) || sizes[0];
}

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

export default function PrintProductDetailClient({ product, websiteContent = {}, catalogImageUrl = "" }) {
  const [fulfillmentMode, setFulfillmentMode] = useState("physical_print");
  const [selectedSize, setSelectedSize] = useState(sizes[1].id);
  const [selectedFrame, setSelectedFrame] = useState("no-frame");
  const [selectedPaper, setSelectedPaper] = useState("photo");
  const [selectedShippingRegion, setSelectedShippingRegion] = useState(shippingRegions[0].id);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState(shippingMethods[0].id);
  const [previewImageUrl, setPreviewImageUrl] = useState("");
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [customFileName, setCustomFileName] = useState("No file selected");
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
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const isCustomPhotoProduct = product.slug === "custom-photo-frame-print";
  const isAmazonProduct = product.isAmazonProduct || false;
  const hasAmazonOffer = Boolean(product.amazonUrl);
  const isDigitalMode = fulfillmentMode === "digital_download";

  const detailHeroMedia = websiteContent?.hero || null;
  const detailGalleryMedia = websiteContent?.gallery || null;
  const activeImageUrl = resolvePrintDetailImage({
    customImageUrl,
    catalogImageUrl,
    gallery: detailGalleryMedia,
    hero: detailHeroMedia,
    fallbackImage: product.image,
  });

  const sizeMeta = useMemo(() => getSizeMeta(selectedSize), [selectedSize]);
  const paperMeta = useMemo(() => paperTypes.find((item) => item.id === selectedPaper) || paperTypes[0], [selectedPaper]);
  const shippingRegion = useMemo(() => shippingRegions.find((item) => item.id === selectedShippingRegion) || shippingRegions[0], [selectedShippingRegion]);
  const shippingMethod = useMemo(() => shippingMethods.find((item) => item.id === selectedShippingMethod) || shippingMethods[0], [selectedShippingMethod]);
  const shippingEstimate = shippingRegion.estimates[selectedShippingMethod] || shippingRegion.estimates[shippingMethods[0].id];
  const selectedShippingRange = selectedFrame === "frame" ? shippingEstimate.frame : shippingEstimate.noFrame;
  const price = (selectedFrame === "frame" ? sizeMeta.frame : sizeMeta.noFrame) + paperMeta.add;
  const usdPrice = toUsdFromInr(price);
  const localEquivalent = toInrFromUsd(usdPrice);
  const digitalLocalEquivalent = toInrFromUsd(DIGITAL_DOWNLOAD_USD);

  const noFramePrice = sizeMeta.noFrame + paperMeta.add;
  const withFramePrice = sizeMeta.frame + paperMeta.add;

  const paymentProofUrl = useMemo(() => {
    const message = [
      `Hi AheadTerra, I have completed payment for: ${product.name}`,
      `Order option: ${isDigitalMode ? "Digital download" : "Print copy"}`,
      isDigitalMode ? `Digital delivery email: ${customerDetails.email || "not provided"}` : `Size: ${sizeMeta.label}`,
      isDigitalMode ? null : `Frame: ${selectedFrame === "frame" ? "With frame" : "No frame"}`,
      isDigitalMode ? null : `Paper: ${paperMeta.label}`,
      isDigitalMode ? null : `Shipping destination: ${shippingRegion.label}`,
      isDigitalMode ? null : `Shipping method: ${shippingMethod.label}`,
      isDigitalMode ? null : `Estimated shipping extra: ${formatUsdRange(selectedShippingRange)} (${formatInrRange(selectedShippingRange)})`,
      customerDetails.name ? `Customer: ${customerDetails.name}` : null,
      customerDetails.phone ? `Phone: ${customerDetails.phone}` : null,
      !isDigitalMode && customerDetails.address ? `Address: ${customerDetails.address}, ${customerDetails.city}, ${customerDetails.country} ${customerDetails.postalCode}` : null,
      isCustomPhotoProduct ? `Customer image: ${customImageUrl ? customFileName : "not uploaded yet"}` : null,
      isDigitalMode ? `Please share full-resolution digital file download access after payment verification.` : `Please verify payment and confirm print production details.`,
    ].filter(Boolean).join("\n");
    return `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;
  }, [customFileName, customImageUrl, customerDetails, isCustomPhotoProduct, isDigitalMode, paperMeta.label, product.name, selectedFrame, selectedShippingRange, shippingMethod.label, shippingRegion.label, sizeMeta.label]);

  const buildCheckoutHref = ({ frameMode, inrAmount, fulfillmentType = "physical_print" }) => {
    const frameLabel = frameMode === "frame" ? "With frame" : "No frame";
    const isDigitalDownload = fulfillmentType === "digital_download";
    const usdAmount = isDigitalDownload ? DIGITAL_DOWNLOAD_USD : toUsdFromInr(inrAmount);
    const localEquivalentAmount = toInrFromUsd(usdAmount);
    const ref = `ATP-PRINT-${product.slug.slice(0, 14).toUpperCase()}-${selectedSize.toUpperCase()}-${isDigitalDownload ? "DIGITAL" : frameMode === "frame" ? "F" : "NF"}`;
    const params = new URLSearchParams({
      amount: String(usdAmount),
      ref,
      source: isDigitalDownload ? "print_store_digital_download" : "print_store",
      title: `${product.name} (${isDigitalDownload ? "Digital download" : frameLabel})`,
      display: `$${usdAmount} (~₹${localEquivalentAmount} local equivalent)`,
      currency: "USD",
      next: paymentProofUrl,
    });
    return `/pay/checkout?${params.toString()}`;
  };

  const drawPreview = async ({ lowRes = false, updatePreview = false } = {}) => {
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!canvas || !image) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const width = lowRes ? 900 : 1200;
    const height = lowRes ? 675 : 900;
    canvas.width = width;
    canvas.height = height;

    context.clearRect(0, 0, width, height);
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);

    const imageRatio = image.naturalWidth / image.naturalHeight;
    const canvasRatio = width / height;
    let drawWidth = width;
    let drawHeight = height;
    let offsetX = 0;
    let offsetY = 0;

    if (imageRatio > canvasRatio) {
      drawHeight = width / imageRatio;
      offsetY = (height - drawHeight) / 2;
    } else {
      drawWidth = height * imageRatio;
      offsetX = (width - drawWidth) / 2;
    }

    context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);

    context.save();
    context.fillStyle = "rgba(255,255,255,0.55)";
    context.font = lowRes ? "bold 52px Arial" : "bold 44px Arial";
    context.textAlign = "center";
    context.translate(width / 2, height / 2);
    context.rotate(-Math.PI / 8);
    context.fillText("AHEADTERRA", 0, -10);
    context.restore();

    context.fillStyle = "rgba(15, 23, 42, 0.78)";
    context.fillRect(0, height - 110, width, 110);
    context.fillStyle = "#fff";
    context.font = "700 34px Arial";
    context.fillText(product.name, width / 2, height - 62);
    context.font = "500 24px Arial";
    context.fillText(`Sample preview only • Full file after payment`, width / 2, height - 28);

    if (lowRes) {
      context.save();
      context.globalAlpha = 0.35;
      context.fillStyle = "#ffffff";
      context.font = "bold 28px Arial";
      context.textAlign = "left";
      for (let y = 60; y < height; y += 120) {
        for (let x = 30; x < width; x += 260) {
          context.save();
          context.translate(x, y);
          context.rotate(-0.35);
          context.fillText("AHEADTERRA", 0, 0);
          context.restore();
        }
      }
      context.restore();
    }

    if (updatePreview) {
      setPreviewImageUrl(canvas.toDataURL("image/jpeg", 0.9));
    }
  };

  const handleDownloadSample = async () => {
    await drawPreview({ lowRes: true });
    const canvas = canvasRef.current;
    if (!canvas) return;

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.78));
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${product.slug}-sample-preview.jpg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCustomImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (customImageUrl) URL.revokeObjectURL(customImageUrl);
    setCustomImageUrl(URL.createObjectURL(file));
    setCustomFileName(file.name);
  };

  const handleCustomerDetailChange = (field) => (event) => {
    setCustomerDetails((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleCheckoutClick = async (event, { frameMode, inrAmount, fulfillmentType = "physical_print" }) => {
    event.preventDefault();
    setOrderSubmitStatus("submitting");
    setOrderSubmitError("");

    const isDigitalDownload = fulfillmentType === "digital_download";
    const checkoutHref = buildCheckoutHref({ frameMode, inrAmount, fulfillmentType });
    const frameLabel = frameMode === "frame" ? "With frame" : "No frame";
    const usdAmount = isDigitalDownload ? DIGITAL_DOWNLOAD_USD : toUsdFromInr(inrAmount);
    const localEquivalentAmount = toInrFromUsd(usdAmount);
    const checkoutShippingRange = frameMode === "frame" ? shippingEstimate.frame : shippingEstimate.noFrame;
    const ref = `ATP-PRINT-${product.slug.slice(0, 14).toUpperCase()}-${selectedSize.toUpperCase()}-${isDigitalDownload ? "DIGITAL" : frameMode === "frame" ? "F" : "NF"}`;

    try {
      const response = await fetch(`${API}/api/print-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceId: ref,
          fulfillmentType,
          source: isDigitalDownload ? "print_product_digital_download" : "print_product_detail",
          productSlug: product.slug,
          productName: product.name,
          theme: product.theme,
          size: isDigitalDownload ? "Digital file" : sizeMeta.label,
          frame: isDigitalDownload ? "No frame - digital download" : frameLabel,
          paper: isDigitalDownload ? "Digital download" : paperMeta.label,
          customNote: product.description,
          customImageStatus: isCustomPhotoProduct ? (customImageUrl ? `Uploaded in browser: ${customFileName}` : "Custom photo not uploaded before checkout") : "Catalog image selected",
          digitalDeliveryEmail: customerDetails.email,
          printPriceUsd: usdAmount,
          printPriceInrEquivalent: localEquivalentAmount,
          shippingRegion: isDigitalDownload ? "Digital delivery" : shippingRegion.label,
          shippingMethod: isDigitalDownload ? "Email / WhatsApp digital delivery" : shippingMethod.label,
          shippingEstimateUsd: isDigitalDownload ? "$0.00" : formatUsdRange(checkoutShippingRange),
          shippingEstimateInr: isDigitalDownload ? "~₹0" : formatInrRange(checkoutShippingRange),
          shippingDelivery: isDigitalDownload ? "After approval and payment confirmation" : shippingEstimate.delivery,
          customer: customerDetails,
          checkoutUrl: typeof window !== "undefined" ? new URL(checkoutHref, window.location.origin).toString() : checkoutHref,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || "Please complete shipping details before payment.");
      }

      const nextUrl = new URL(checkoutHref, window.location.origin);
      nextUrl.searchParams.set("printOrderId", data.orderId || "");
      window.location.assign(`${nextUrl.pathname}${nextUrl.search}`);
    } catch (error) {
      setOrderSubmitStatus("error");
      setOrderSubmitError(error?.message || "Could not save order details. Please try again.");
    }
  };

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;

    setPreviewImageUrl("");
    const onLoad = () => drawPreview({ lowRes: false, updatePreview: true });
    image.addEventListener("load", onLoad);
    if (image.complete) {
      drawPreview({ lowRes: false, updatePreview: true });
    }

    return () => image.removeEventListener("load", onLoad);
  }, [activeImageUrl]);

  useEffect(() => {
    return () => {
      if (customImageUrl) URL.revokeObjectURL(customImageUrl);
    };
  }, [customImageUrl]);

  useEffect(() => {
    if (isAmazonProduct) {
      setSelectedPaper("pp-vinyl");
    }
  }, [isAmazonProduct]);

  const detailHero = websiteContent?.hero || null;
  const detailPricing = websiteContent?.pricing || null;
  const detailGallery = websiteContent?.gallery || null;
  const detailCta = websiteContent?.cta || null;
  const detailHeroImageUrl = detailHero ? getWebsiteContentImage(detailHero, "") : "";
  const detailGalleryImageUrl = detailGallery ? getWebsiteContentImage(detailGallery, "") : "";

  return (
    <main className="print-detail-page">
      <section data-cms-section="hero" className="detail-shell">
        <div className="detail-top">
          <div>
            <p className="detail-kicker">AheadTerra</p>
            <h1 data-cms-field="title">{detailHero?.title || product.name}</h1>
            <p data-cms-field="subtitle" className="detail-copy">{detailHero?.subtitle || "Download a low-resolution sample preview. Full-resolution digital delivery is shared after payment verification."}</p>
          </div>
          <div className="detail-top-actions">
            <div className="print-share-slot">
              <RowShareMenu
                url={`https://aheadterra.com/print/${product.slug}`}
                title={`${product.name} - AheadTerra Print Studio`}
                description={`${product.description} Order as a premium wall print with secure checkout and delivery after payment verification.`}
                image={product.shareImage || product.image}
              />
            </div>
            <Link href="/print" className="back-link">Back to catalog</Link>
            {detailCta?.ctaHref ? <a href={detailCta.ctaHref} target={detailCta.ctaExternal ? '_blank' : undefined} rel={detailCta.ctaExternal ? 'noreferrer' : undefined} className="back-link">{detailCta.ctaLabel || 'View this offer'}</a> : null}
          </div>
        </div>

        <div className="detail-grid">
          <div data-cms-section="gallery" className="preview-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={imageRef} crossOrigin="anonymous" src={activeImageUrl} alt={customImageUrl ? "Uploaded custom photo frame preview" : product.imageAlt} className="hidden-loader" />
            <div className="preview-frame">
              <div className="preview-photo-wrap">
                {previewImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previewImageUrl} alt={product.imageAlt} className="preview-photo" />
                ) : (
                  <div className="preview-loading">Preparing {activeImageUrl.split('/').pop()}</div>
                )}
              </div>
            </div>
            <canvas ref={canvasRef} className="hidden-canvas" />
          </div>

          <div className="detail-panel">
            <div className="detail-price">
              {detailPricing?.title ? <strong style={{ fontSize: 16 }}>{detailPricing.title}</strong> : null}
              {detailPricing?.subtitle ? <span>{detailPricing.subtitle}</span> : null}
              <strong>${isDigitalMode ? DIGITAL_DOWNLOAD_USD : usdPrice}</strong>
              <span>{isDigitalMode ? `Digital file delivery • ~₹${digitalLocalEquivalent} local equivalent` : `Physical prints start at $6 • ~₹${localEquivalent} local equivalent`}</span>
              <em>{isDigitalMode ? "Full-resolution file is shared after payment verification." : `Digital download only: $${DIGITAL_DOWNLOAD_USD} (~₹${digitalLocalEquivalent})`}</em>
            </div>

            {hasAmazonOffer ? (
              <div className="amazon-notice">
                <strong>Available on Amazon.in</strong>
                <p>This sticker is sold on Amazon with fast delivery, easy returns, and secure payments.</p>
                <a href={product.amazonUrl} target="_blank" rel="noreferrer" className="amazon-button">
                  Buy on Amazon
                </a>
              </div>
            ) : null}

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
            <p className="detail-sub">{isDigitalMode ? "Enter email and contact details for digital delivery." : "Select size, paper, and frame option."}</p>

            {!isDigitalMode ? (
              <>
                <label>
                  Size
                  <select value={selectedSize} onChange={(event) => setSelectedSize(event.target.value)}>
                    {sizes.map((size) => (
                      <option key={size.id} value={size.id}>{size.label}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Frame
                  <select value={selectedFrame} onChange={(event) => setSelectedFrame(event.target.value)}>
                    <option value="no-frame">Without frame</option>
                    <option value="frame">With frame</option>
                  </select>
                </label>

                <label>
                  Paper
                  <select value={selectedPaper} onChange={(event) => setSelectedPaper(event.target.value)}>
                    {paperTypes.map((paper) => (
                      <option key={paper.id} value={paper.id}>{paper.label}</option>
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
            ) : null}

            {isCustomPhotoProduct ? (
              <label>
                Choose your photo
                <input type="file" accept="image/*" onChange={handleCustomImageUpload} />
                <span className="upload-note">{customFileName}</span>
              </label>
            ) : null}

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
                <input type="email" value={customerDetails.email} onChange={handleCustomerDetailChange("email")} placeholder={isDigitalMode ? "Required for digital download" : "Optional, for receipt"} />
              </label>
              {!isDigitalMode ? (
                <>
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
              ) : null}
            </div>

            <div className="detail-actions">
              <button type="button" onClick={handleDownloadSample}>Download sample preview</button>
              <button type="button" onClick={(event) => handleCheckoutClick(event, { frameMode: selectedFrame, inrAmount: price, fulfillmentType: fulfillmentMode })} disabled={orderSubmitStatus === "submitting"}>
                {orderSubmitStatus === "submitting" ? "Saving details..." : isDigitalMode ? "Pay $5 for digital download" : "Pay for print copy"}
              </button>
            </div>
            {orderSubmitError ? <div className="order-error">{orderSubmitError}</div> : null}

            <div className="payment-note">
              <strong>Order process:</strong> We confirm artwork, final size, print price, and standard shipping or pickup charges before production. Shipping is extra and depends on delivery address, package size, and courier rate.
            </div>

            {!isDigitalMode ? (
              <div className="shipping-estimate">
                <strong>Estimated shipping extra</strong>
                <span>{shippingRegion.label} • {shippingMethod.label}</span>
                <b>{formatUsdRange(selectedShippingRange)} ({formatInrRange(selectedShippingRange)})</b>
                <small>Delivery estimate: {shippingEstimate.delivery}</small>
                <small>Conversion used for shipping estimate: $1 = ₹{shippingUsdToInrRate.toFixed(2)}</small>
                <small>No frame: {formatUsdRange(shippingEstimate.noFrame)} ({formatInrRange(shippingEstimate.noFrame)}) • Light frame: {formatUsdRange(shippingEstimate.frame)} ({formatInrRange(shippingEstimate.frame)})</small>
                {shippingRegion.note ? <small>{shippingRegion.note}</small> : null}
              </div>
            ) : null}

            <div className="print-process">
              <strong>After you order</strong>
              <ol>
                <li>{isDigitalMode ? "Confirm your email and WhatsApp number for full-resolution digital delivery." : "Share or upload the final image and confirm size, frame, paper, delivery country, city, postal code, and phone number."}</li>
                <li>Approve the watermarked preview or requested correction before print.</li>
                <li>Pay securely by PayPal/Razorpay, then share proof if requested.</li>
                <li>{isDigitalMode ? "The full-resolution file is shared after payment verification." : "Printing starts after confirmation; made-to-order prints cannot be cancelled once production begins."}</li>
                <li>{isDigitalMode ? "No shipping address is needed for digital download orders." : "Courier or pickup details are confirmed before dispatch, and tracking is shared when available."}</li>
              </ol>
            </div>

            {!isDigitalMode ? (
              <div className="detail-order-links">
                <button type="button" onClick={(event) => handleCheckoutClick(event, { frameMode: "no-frame", inrAmount: noFramePrice })} disabled={orderSubmitStatus === "submitting"}>
                  Order without frame
                </button>
                <button type="button" onClick={(event) => handleCheckoutClick(event, { frameMode: "frame", inrAmount: withFramePrice })} disabled={orderSubmitStatus === "submitting"}>
                  Order with frame
                </button>
                <a href={paymentProofUrl} target="_blank" rel="noreferrer">
                  I have paid - confirm print order
                </a>
              </div>
            ) : (
              <div className="detail-order-links">
                <a href={paymentProofUrl} target="_blank" rel="noreferrer">
                  I have paid - send digital file
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      <div data-cms-section="pricing" className="detail-panel">
        <div className="detail-price">
          <strong>${isDigitalMode ? DIGITAL_DOWNLOAD_USD : usdPrice}</strong>
          <span>{isDigitalMode ? `Digital file delivery • ~₹${digitalLocalEquivalent} local equivalent` : `Physical prints start at $6 • ~₹${localEquivalent} local equivalent`}</span>
          <em>{isDigitalMode ? "Full-resolution file is shared after payment verification." : `Digital download only: $${DIGITAL_DOWNLOAD_USD} (~₹${digitalLocalEquivalent})`}</em>
        </div>

        {hasAmazonOffer ? (
          <div className="amazon-notice">
            <strong>Available on Amazon.in</strong>
            <p>This sticker is sold on Amazon with fast delivery, easy returns, and secure payments.</p>
            <a href={product.amazonUrl} target="_blank" rel="noreferrer" className="amazon-button">
              Buy on Amazon
            </a>
          </div>
        ) : null}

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
        <p className="detail-sub">{isDigitalMode ? "Enter email and contact details for digital delivery." : "Select size, paper, and frame option."}</p>

        {!isDigitalMode ? (
          <>
            <label>
              Size
              <select value={selectedSize} onChange={(event) => setSelectedSize(event.target.value)}>
                {sizes.map((size) => (
                  <option key={size.id} value={size.id}>{size.label}</option>
                ))}
              </select>
            </label>

            <label>
              Frame
              <select value={selectedFrame} onChange={(event) => setSelectedFrame(event.target.value)}>
                <option value="no-frame">Without frame</option>
                <option value="frame">With frame</option>
              </select>
            </label>

            <label>
              Paper
              <select value={selectedPaper} onChange={(event) => setSelectedPaper(event.target.value)}>
                {paperTypes.map((paper) => (
                  <option key={paper.id} value={paper.id}>{paper.label}</option>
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
        ) : null}

        {isCustomPhotoProduct ? (
          <label>
            Choose your photo
            <input type="file" accept="image/*" onChange={handleCustomImageUpload} />
            <span className="upload-note">{customFileName}</span>
          </label>
        ) : null}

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
            <input type="email" value={customerDetails.email} onChange={handleCustomerDetailChange("email")} placeholder={isDigitalMode ? "Required for digital download" : "Optional, for receipt"} />
          </label>
          {!isDigitalMode ? (
            <>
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
          ) : null}
        </div>

        <div className="detail-actions">
          <button type="button" onClick={handleDownloadSample}>Download sample preview</button>
          <button type="button" onClick={(event) => handleCheckoutClick(event, { frameMode: selectedFrame, inrAmount: price, fulfillmentType: fulfillmentMode })} disabled={orderSubmitStatus === "submitting"}>
            {orderSubmitStatus === "submitting" ? "Saving details..." : isDigitalMode ? "Pay $5 for digital download" : "Pay for print copy"}
          </button>
        </div>
        {orderSubmitError ? <div className="order-error">{orderSubmitError}</div> : null}

        <div className="payment-note">
          <strong>Order process:</strong> We confirm artwork, final size, print price, and standard shipping or pickup charges before production. Shipping is extra and depends on delivery address, package size, and courier rate.
        </div>

        {!isDigitalMode ? (
          <div className="shipping-estimate">
            <strong>Estimated shipping extra</strong>
            <span>{shippingRegion.label} • {shippingMethod.label}</span>
            <b>{formatUsdRange(selectedShippingRange)} ({formatInrRange(selectedShippingRange)})</b>
            <small>Delivery estimate: {shippingEstimate.delivery}</small>
            <small>Conversion used for shipping estimate: $1 = ₹{shippingUsdToInrRate.toFixed(2)}</small>
            <small>No frame: {formatUsdRange(shippingEstimate.noFrame)} ({formatInrRange(shippingEstimate.noFrame)}) • Light frame: {formatUsdRange(shippingEstimate.frame)} ({formatInrRange(shippingEstimate.frame)})</small>
            {shippingRegion.note ? <small>{shippingRegion.note}</small> : null}
          </div>
        ) : null}

        <div className="print-process">
          <strong>After you order</strong>
          <ol>
            <li>{isDigitalMode ? "Confirm your email and WhatsApp number for full-resolution digital delivery." : "Share or upload the final image and confirm size, frame, paper, delivery country, city, postal code, and phone number."}</li>
            <li>Approve the watermarked preview or requested correction before print.</li>
            <li>Pay securely by PayPal/Razorpay, then share proof if requested.</li>
            <li>{isDigitalMode ? "The full-resolution file is shared after payment verification." : "Printing starts after confirmation; made-to-order prints cannot be cancelled once production begins."}</li>
            <li>{isDigitalMode ? "No shipping address is needed for digital download orders." : "Courier or pickup details are confirmed before dispatch, and tracking is shared when available."}</li>
          </ol>
        </div>

        {!isDigitalMode ? (
          <div className="detail-order-links">
            <button type="button" onClick={(event) => handleCheckoutClick(event, { frameMode: "no-frame", inrAmount: noFramePrice })} disabled={orderSubmitStatus === "submitting"}>
              Order without frame
            </button>
            <button type="button" onClick={(event) => handleCheckoutClick(event, { frameMode: "frame", inrAmount: withFramePrice })} disabled={orderSubmitStatus === "submitting"}>
              Order with frame
            </button>
            <a href={paymentProofUrl} target="_blank" rel="noreferrer">
              I have paid - confirm print order
            </a>
          </div>
        ) : (
          <div className="detail-order-links">
            <a href={paymentProofUrl} target="_blank" rel="noreferrer">
              I have paid - send digital file
            </a>
          </div>
        )}
      </div>

      <style>{`
        .print-detail-page {
          min-height: 100vh;
          padding: 24px;
          background: radial-gradient(circle at top, #fff7ed 0, #f8fafc 40%, #eef2ff 100%);
          color: #0f172a;
        }
        .detail-shell {
          max-width: 1200px;
          margin: 0 auto;
          background: rgba(255,255,255,0.96);
          border: 1px solid #e2e8f0;
          border-radius: 24px;
          padding: 24px;
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
        }
        .detail-top {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          align-items: flex-start;
          margin-bottom: 20px;
        }
        .detail-top-actions {
          display: grid;
          gap: 10px;
          justify-items: end;
        }
        .print-share-slot {
          position: relative;
          width: 160px;
          min-height: 36px;
        }
        .detail-kicker {
          margin: 0 0 8px;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: #b91c1c;
          font-weight: 800;
          font-size: 12px;
        }
        .detail-top h1 {
          margin: 0;
          font-size: clamp(28px, 4vw, 48px);
          line-height: 1.05;
        }
        .detail-copy {
          margin: 10px 0 0;
          color: #475569;
          line-height: 1.6;
          max-width: 720px;
        }
        .back-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 10px 14px;
          border-radius: 12px;
          text-decoration: none;
          background: #fff;
          color: #0f172a;
          border: 1px solid #cbd5e1;
          font-weight: 800;
        }
        .detail-grid {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 18px;
        }
        .preview-card, .detail-panel {
          border-radius: 20px;
          border: 1px solid #e2e8f0;
          background: #fff;
          padding: 16px;
        }
        .preview-frame {
          border-radius: 18px;
          overflow: hidden;
          background: linear-gradient(135deg, #0f172a, #111827);
          min-height: 560px;
          display: grid;
          place-items: center;
        }
        .preview-photo-wrap {
          position: relative;
          width: 100%;
          height: 100%;
        }
        .preview-photo {
          width: 100%;
          height: 560px;
          object-fit: cover;
          display: block;
        }
        .preview-loading {
          width: 100%;
          height: 560px;
          display: grid;
          place-items: center;
          color: #fff;
          background: linear-gradient(135deg, #111827 0%, #7f1d1d 100%);
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          text-align: center;
          padding: 24px;
        }
        .detail-panel {
          display: grid;
          gap: 14px;
          align-content: start;
        }
        .detail-price {
          color: #0f172a;
          display: grid;
          gap: 4px;
        }
        .detail-price strong {
          font-size: 42px;
          font-weight: 900;
          line-height: 1;
        }
        .detail-price span {
          color: #64748b;
          font-size: 14px;
          font-weight: 800;
        }
        .detail-price em {
          color: #854d0e;
          font-size: 13px;
          font-style: normal;
          font-weight: 900;
        }
        .detail-sub {
          margin: 0;
          color: #475569;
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
          border: 0;
          border-radius: 12px;
          padding: 10px 12px;
          color: #475569;
          background: transparent;
          cursor: pointer;
          text-align: left;
        }
        .mode-switch button.active {
          color: #fff;
          background: linear-gradient(135deg, #0f766e 0%, #7c3aed 100%);
          box-shadow: 0 10px 18px rgba(15, 118, 110, 0.18);
        }
        .mode-switch strong {
          font-size: 13px;
          line-height: 1.2;
        }
        .mode-switch span {
          font-size: 12px;
          font-weight: 800;
          opacity: 0.86;
        }
        .detail-panel label {
          display: grid;
          gap: 6px;
          font-weight: 800;
          color: #0f172a;
        }
        .detail-panel select,
        .detail-panel input[type="text"],
        .detail-panel input[type="email"],
        .detail-panel textarea,
        .detail-panel input[type="file"] {
          width: 100%;
          padding: 12px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
        }
        .shipping-details-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          padding: 14px;
          border-radius: 16px;
          border: 1px solid #c7d2fe;
          background: #eef2ff;
        }
        .shipping-details-form > strong,
        .shipping-details-form .full-row {
          grid-column: 1 / -1;
        }
        .shipping-details-form > strong {
          color: #3730a3;
          font-size: 14px;
        }
        .upload-note {
          color: #64748b;
          font-size: 12px;
          font-weight: 700;
          line-height: 1.4;
        }
        .detail-actions,
        .detail-order-links {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        .payment-note {
          border: 1px solid #fde68a;
          background: #fffbeb;
          border-radius: 12px;
          padding: 10px 12px;
          color: #92400e;
          line-height: 1.5;
          font-size: 13px;
        }
        .shipping-estimate {
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          border-radius: 12px;
          padding: 12px;
          color: #0f172a;
        }
        .shipping-estimate strong,
        .shipping-estimate span,
        .shipping-estimate b,
        .shipping-estimate small {
          display: block;
          line-height: 1.5;
        }
        .shipping-estimate strong { color: #334155; margin-bottom: 4px; }
        .shipping-estimate b { font-size: 20px; margin-top: 4px; }
        .shipping-estimate span,
        .shipping-estimate small { color: #475569; font-size: 13px; }
        .print-process {
          border: 1px solid #bbf7d0;
          background: #f0fdf4;
          border-radius: 12px;
          padding: 12px;
          color: #14532d;
        }
        .print-process strong {
          display: block;
          margin-bottom: 8px;
          color: #166534;
        }
        .print-process ol {
          margin: 0;
          padding-left: 20px;
          display: grid;
          gap: 6px;
        }
        .print-process li {
          color: #166534;
          font-size: 13px;
          line-height: 1.5;
        }
        .detail-actions button,
        .detail-actions a,
        .detail-order-links a,
        .detail-order-links button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 12px 14px;
          border-radius: 12px;
          text-decoration: none;
          font-weight: 800;
          border: 1px solid #0f766e;
          color: #fff;
          background: linear-gradient(135deg, #0f766e 0%, #7c3aed 100%);
        }
        .detail-actions button:disabled,
        .detail-order-links button:disabled { opacity: 0.72; cursor: wait; }
        .detail-order-links a:last-child {
          background: linear-gradient(135deg, #0f172a 0%, #1d4ed8 100%);
          color: #fff;
          border: 1px solid #1d4ed8;
        }
        .amazon-notice {
          display: grid;
          gap: 8px;
          padding: 14px;
          border-radius: 16px;
          border: 2px solid #1e40af;
          background: linear-gradient(135deg, #eff6ff, #f0f9ff);
          color: #1e3a8a;
        }
        .amazon-notice strong {
          color: #1e40af;
          font-size: 14px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .amazon-notice p {
          margin: 0;
          font-size: 13px;
          line-height: 1.5;
          color: #1e3a8a;
        }
        .amazon-action .amazon-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          border-radius: 12px;
          text-decoration: none;
          font-weight: 800;
          color: #fff;
          background: linear-gradient(135deg, #ff9900 0%, #ff7700 100%);
          box-shadow: 0 10px 20px rgba(255, 153, 0, 0.2);
          border: 0;
          cursor: pointer;
        }
        .amazon-action .amazon-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 28px rgba(255, 153, 0, 0.3);
        }
        .order-error {
          border: 1px solid #fecaca;
          background: #fef2f2;
          color: #991b1b;
          border-radius: 12px;
          padding: 10px 12px;
          font-size: 13px;
          font-weight: 800;
        }
        .hidden-loader,
        .hidden-canvas {
          position: absolute;
          left: -99999px;
          width: 1px;
          height: 1px;
          opacity: 0;
        }
        @media (max-width: 900px) {
          .detail-grid {
            grid-template-columns: 1fr;
          }
          .detail-top {
            flex-direction: column;
          }
          .preview-frame,
          .preview-photo,
          .preview-loading {
            min-height: 420px;
            height: 420px;
          }
        }
      `}</style>
    </main>
  );
}