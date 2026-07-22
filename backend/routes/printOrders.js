import express from "express";
import rateLimit from "express-rate-limit";
import PrintOrder from "../models/PrintOrder.js";
import { canSendMail, getMailer } from "../utils/mailer.js";

const router = express.Router();

const printOrderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const PHONE_REGEX = /^[+()\-\s\d]{7,20}$/;

function clean(value, max = 1000) {
  return String(value || "").trim().slice(0, max);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function buildRows(rows) {
  return rows
    .map(([label, value]) => `<tr><td style="font-weight:700;width:180px;padding:6px;border-bottom:1px solid #e5e7eb;">${escapeHtml(label)}</td><td style="padding:6px;border-bottom:1px solid #e5e7eb;">${escapeHtml(value || "(not provided)")}</td></tr>`)
    .join("");
}

router.get("/", (_req, res) => {
  res.json({ ok: true, route: "/api/print-orders", accepts: "POST" });
});

router.post("/", printOrderLimiter, async (req, res, next) => {
  try {
    const body = req.body || {};
    const customer = body.customer || {};
    const name = clean(customer.name, 200);
    const email = clean(customer.email, 320);
    const phone = clean(customer.phone, 50);
    const country = clean(customer.country, 120);
    const city = clean(customer.city, 120);
    const postalCode = clean(customer.postalCode, 40);
    const address = clean(customer.address, 1000);
    const fulfillmentType = clean(body.fulfillmentType, 40) || "physical_print";
    const isDigitalDownload = fulfillmentType === "digital_download";

    if (!name || name.length < 2) return res.status(400).json({ message: "Please add customer name before payment." });
    if (!phone || !PHONE_REGEX.test(phone)) return res.status(400).json({ message: "Please add a valid WhatsApp/phone number before payment." });
    if (email && !EMAIL_REGEX.test(email)) return res.status(400).json({ message: "Please add a valid email or leave it blank." });
    if (isDigitalDownload && !email) return res.status(400).json({ message: "Please add email for digital download delivery." });
    if (!isDigitalDownload && (!country || !city || !postalCode || !address)) {
      return res.status(400).json({ message: "Please add full shipping country, city, postal code, and address before payment." });
    }

    const referenceId = clean(body.referenceId, 120) || `ATP-PRINT-${Date.now()}`;
    const order = await PrintOrder.create({
      referenceId,
      fulfillmentType,
      source: clean(body.source, 80) || "print_store",
      productSlug: clean(body.productSlug, 180),
      productName: clean(body.productName, 240),
      theme: clean(body.theme, 180),
      size: clean(body.size, 120),
      frame: clean(body.frame, 80),
      paper: clean(body.paper, 120),
      customNote: clean(body.customNote, 1000),
      customImageStatus: clean(body.customImageStatus, 120),
      digitalDeliveryEmail: clean(body.digitalDeliveryEmail, 320) || email,
      printPriceUsd: Number(body.printPriceUsd) || 0,
      printPriceInrEquivalent: Number(body.printPriceInrEquivalent) || 0,
      shippingRegion: clean(body.shippingRegion, 180),
      shippingMethod: clean(body.shippingMethod, 180),
      shippingEstimateUsd: clean(body.shippingEstimateUsd, 80),
      shippingEstimateInr: clean(body.shippingEstimateInr, 80),
      shippingDelivery: clean(body.shippingDelivery, 120),
      customer: { name, email, phone, country, city, postalCode, address },
      payment: {
        checkoutUrl: clean(body.checkoutUrl, 2000),
        gateway: "paypal_razorpay_checkout",
      },
      meta: {
        ip: req.ip,
        userAgent: req.get("user-agent") || undefined,
        referer: req.get("referer") || undefined,
      },
    });

    let mailSent = false;
    if (canSendMail()) {
      const mailer = getMailer();
      const from = mailer.defaultFrom;
      const to = "himanshu@aheadterra.com";
      const subject = `New print order details — ${referenceId} — ${name}`;
      const text = [
        "New Terra Print Studio order details saved before payment:",
        "",
        `Reference: ${referenceId}`,
        `Fulfillment: ${isDigitalDownload ? "Digital download" : "Physical print"}`,
        `Product: ${order.productName || "Custom print"}`,
        `Theme: ${order.theme || "(not provided)"}`,
        `Size: ${order.size || "(not provided)"}`,
        `Frame: ${order.frame || "(not provided)"}`,
        `Paper: ${order.paper || "(not provided)"}`,
        `Print price: $${order.printPriceUsd || 0} (~₹${order.printPriceInrEquivalent || 0})`,
        isDigitalDownload ? `Digital delivery email: ${order.digitalDeliveryEmail || email}` : `Shipping: ${order.shippingRegion || "(not provided)"} / ${order.shippingMethod || "(not provided)"}`,
        isDigitalDownload ? null : `Shipping estimate: ${order.shippingEstimateUsd || "(not provided)"} (${order.shippingEstimateInr || "(not provided)"})`,
        isDigitalDownload ? null : `Delivery: ${order.shippingDelivery || "(not provided)"}`,
        "",
        `Name: ${name}`,
        `Phone: ${phone}`,
        email ? `Email: ${email}` : "Email: (not provided)",
        `Country: ${country}`,
        `City: ${city}`,
        `Postal code: ${postalCode}`,
        `Address: ${address}`,
        "",
        order.customNote ? `Note: ${order.customNote}` : null,
        order.customImageStatus ? `Image: ${order.customImageStatus}` : null,
        order.payment.checkoutUrl ? `Checkout: ${order.payment.checkoutUrl}` : null,
        `Mongo ID: ${order._id}`,
      ].filter(Boolean).join("\n");

      const html = `
        <div style="font-family:Arial,sans-serif;line-height:1.5;color:#1f2937;">
          <h2 style="margin:0 0 12px;">New Terra Print Studio order details</h2>
          <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;max-width:760px;">
            ${buildRows([
              ["Reference", referenceId],
              ["Fulfillment", isDigitalDownload ? "Digital download" : "Physical print"],
              ["Product", order.productName || "Custom print"],
              ["Theme", order.theme],
              ["Size", order.size],
              ["Frame", order.frame],
              ["Paper", order.paper],
              ["Print price", `$${order.printPriceUsd || 0} (~₹${order.printPriceInrEquivalent || 0})`],
              ["Digital delivery email", isDigitalDownload ? order.digitalDeliveryEmail || email : ""],
              ["Shipping", isDigitalDownload ? "Not required" : `${order.shippingRegion || ""} / ${order.shippingMethod || ""}`],
              ["Shipping estimate", isDigitalDownload ? "Not required" : `${order.shippingEstimateUsd || ""} (${order.shippingEstimateInr || ""})`],
              ["Delivery", isDigitalDownload ? "Email delivery after approval/payment" : order.shippingDelivery],
              ["Name", name],
              ["Phone", phone],
              ["Email", email || "(not provided)"],
              ["Country", country],
              ["City", city],
              ["Postal code", postalCode],
              ["Address", address],
              ["Note", order.customNote],
              ["Image", order.customImageStatus],
              ["Mongo ID", String(order._id)],
            ])}
          </table>
          ${order.payment.checkoutUrl ? `<p style="margin-top:12px;"><a href="${escapeHtml(order.payment.checkoutUrl)}">Open checkout URL</a></p>` : ""}
        </div>
      `;

      await mailer.sendMail({ from, to, cc: "himanshu.inperson@gmail.com", subject, text, html, replyTo: email || undefined });
      mailSent = true;
    }

    res.status(201).json({ ok: true, orderId: order._id, referenceId, mailSent });
  } catch (err) {
    next(err);
  }
});

export default router;