import express from "express";
import rateLimit from "express-rate-limit";
import CctvInstallationRequest from "../models/CctvInstallationRequest.js";
import { canSendMail, getMailer } from "../utils/mailer.js";

const router = express.Router();
const requestLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 12, standardHeaders: true, legacyHeaders: false });
const PHONE_REGEX = /^[+()\-\s\d]{7,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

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

router.get("/", (_req, res) => res.json({ ok: true, route: "/api/cctv-installation", accepts: "POST" }));

router.post("/", requestLimiter, async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = clean(body.name, 200);
    const phone = clean(body.phone, 50);
    const email = clean(body.email, 320);
    const country = clean(body.country, 120);
    const city = clean(body.city, 120);
    const postalCode = clean(body.postalCode, 40);
    const address = clean(body.address, 1000);
    const notes = clean(body.notes, 2000);
    const cameraCount = Math.max(1, Math.min(32, Number.parseInt(body.cameraCount, 10) || 1));
    const requestedPrice = Number(body.packagePriceUsd);

    if (name.length < 2) return res.status(400).json({ ok: false, message: "Please enter your name." });
    if (!PHONE_REGEX.test(phone)) return res.status(400).json({ ok: false, message: "Please enter a valid phone or WhatsApp number." });
    if (email && !EMAIL_REGEX.test(email)) return res.status(400).json({ ok: false, message: "Please enter a valid email address or leave it blank." });
    if (!country || !city || !postalCode || !address) return res.status(400).json({ ok: false, message: "Please enter the complete installation address." });
    if (requestedPrice !== 30) return res.status(400).json({ ok: false, message: "The CCTV installation package price is $30 USD." });

    const referenceId = `CCTV-INSTALL-${Date.now().toString(36).toUpperCase()}`;
    const request = await CctvInstallationRequest.create({
      referenceId,
      name,
      phone,
      email,
      country,
      city,
      postalCode,
      address,
      cameraCount,
      packagePriceUsd: 30,
      requestedRetention: "6 months",
      notes,
      sourceUrl: clean(body.sourceUrl, 2000),
      meta: {
        ip: req.ip,
        userAgent: req.get("user-agent") || undefined,
        referer: req.get("referer") || undefined,
      },
    });

    let mailSent = false;
    if (canSendMail()) {
      const mailer = getMailer();
      const subject = `CCTV installation request — ${referenceId} — ${name}`;
      const text = [
        "New CCTV installation request (saved before payment):",
        `Reference: ${referenceId}`,
        "Package: Full CCTV camera installation with six-month recording requested",
        "Package price: $30 USD",
        `Camera count: ${cameraCount}`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Email: ${email || "(not provided)"}`,
        `Installation address: ${address}, ${city}, ${country} ${postalCode}`,
        `Site notes: ${notes || "(not provided)"}`,
        `Source: ${request.sourceUrl || "(not provided)"}`,
        "Confirm area coverage, equipment compatibility, storage capacity, and recording retention before scheduling.",
      ].join("\n");
      const html = `
        <div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2a44;">
          <h2>New CCTV installation request</h2>
          <p><strong>Reference:</strong> ${escapeHtml(referenceId)}</p>
          <p><strong>Package:</strong> Full CCTV installation · six-month recording requested · $30 USD</p>
          <p><strong>Camera count:</strong> ${cameraCount}</p>
          <p><strong>Customer:</strong> ${escapeHtml(name)} · ${escapeHtml(phone)} · ${escapeHtml(email || "No email")}</p>
          <p><strong>Installation address:</strong> ${escapeHtml(`${address}, ${city}, ${country} ${postalCode}`)}</p>
          <p><strong>Site notes:</strong><br/>${escapeHtml(notes || "Not provided").replace(/\n/g, "<br/>")}</p>
          <p>Confirm service-area coverage, equipment compatibility, storage capacity, and retention before scheduling.</p>
          <p><strong>Request ID:</strong> ${escapeHtml(String(request._id))}</p>
        </div>`;
      await mailer.sendMail({ from: mailer.defaultFrom, to: "himanshu@aheadterra.com", cc: "himanshu.inperson@gmail.com", subject, text, html, replyTo: email || undefined });
      mailSent = true;
    }

    return res.status(201).json({ ok: true, referenceId, requestId: request._id, mailSent });
  } catch (error) {
    return next(error);
  }
});

export default router;
