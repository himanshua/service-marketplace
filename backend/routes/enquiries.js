import express from "express";
import rateLimit from "express-rate-limit";
import { getMailer } from "../utils/mailer.js";
import { notifyEnquiryOnWhatsApp } from "../utils/whatsapp.js";
import Enquiry from "../models/Enquiry.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();

const enquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const PHONE_REGEX = /^[+()\-\s\d]{7,20}$/;

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * @swagger
 * /api/enquiries:
 *   post:
 *     summary: Send a private car service enquiry email
 *     description: Sends an enquiry to the site operator via SMTP.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               phone: { type: string }
 *               email: { type: string }
 *               pickup: { type: string }
 *               drop: { type: string }
 *               date: { type: string }
 *               time: { type: string }
 *               tripType: { type: string }
 *               passengers: { type: string }
 *               message: { type: string }
 *               sourceUrl: { type: string }
 *     responses:
 *       200:
 *         description: Enquiry accepted.
 */
router.post("/", enquiryLimiter, async (req, res, next) => {
  try {
    const {
      enquiryType,
      name,
      phone,
      email,
      pickup,
      drop,
      date,
      time,
      tripType,
      vehicle,
      passengers,
      message,
      officeLocation,
      website,
      budget,
      timeline,
      sourceUrl,
    } = req.body || {};

    const cleanType = String(enquiryType || "car").trim().toLowerCase();
    const cleanName = String(name || "").trim();
    const cleanPhone = String(phone || "").trim();
    const cleanEmail = String(email || "").trim();
    const cleanPickup = String(pickup || "").trim();
    const cleanDrop = String(drop || "").trim();
    const cleanDate = String(date || "").trim();
    const cleanTime = String(time || "").trim();
    const cleanTripType = String(tripType || "").trim();
    const cleanVehicle = String(vehicle || "").trim();
    const cleanPassengers = String(passengers || "").trim();
    const cleanMessage = String(message || "").trim();
    const cleanOfficeLocation = String(officeLocation || "").trim();
    const cleanWebsite = String(website || "").trim();
    const cleanBudget = String(budget || "").trim();
    const cleanTimeline = String(timeline || "").trim();
    const cleanSourceUrl = String(sourceUrl || "").trim();

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ message: "Please add your name." });
    }

    const isWebDev =
      cleanType === "webdev" ||
      cleanType === "web" ||
      cleanType === "dev" ||
      cleanType === "web-development";

    const isSolar =
      cleanType === "solar" ||
      cleanType === "solarpanel" ||
      cleanType === "solar-panel" ||
      cleanType === "solar_install";

    const isPsychic =
      cleanType === "psychic" ||
      cleanType === "astrobhai" ||
      cleanType === "nebula" ||
      cleanType === "chat";

    const isHotel =
      cleanType === "hotel" ||
      cleanType === "hotels" ||
      cleanType === "stay" ||
      cleanType === "room";

    const normalizedType = isWebDev
      ? "webdev"
      : isSolar
        ? "solar"
        : isPsychic
          ? "psychic"
          : isHotel
            ? "hotel"
            : "car";

    if (normalizedType !== "psychic") {
      if (!cleanPhone || !PHONE_REGEX.test(cleanPhone)) {
        return res.status(400).json({ message: "Please add a valid phone/WhatsApp number." });
      }
      if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({ message: "Please add a valid email (or leave it blank)." });
      }
    } else {
      if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({ message: "Please add a valid email address." });
      }
      if (cleanPhone && !PHONE_REGEX.test(cleanPhone)) {
        return res.status(400).json({ message: "Please add a valid phone/WhatsApp number (or leave it blank)." });
      }
    }

    if (normalizedType === "car") {
      if (!cleanDrop || cleanDrop.length < 2) {
        return res.status(400).json({ message: "Please add your drop location." });
      }
    } else if (normalizedType === "hotel") {
      if (!cleanTimeline || cleanTimeline.length < 4) {
        return res.status(400).json({ message: "Please add your check-in date." });
      }
      if (!cleanMessage || cleanMessage.length < 10) {
        return res.status(400).json({ message: "Please add your hotel requirement (at least 10 characters)." });
      }
    } else {
      if (!cleanMessage || cleanMessage.length < 10) {
        const msg = normalizedType === "solar"
          ? "Please describe your solar panel requirement (at least 10 characters)."
          : normalizedType === "psychic"
            ? "Please write your question (at least 10 characters)."
            : "Please describe your web development requirement (at least 10 characters).";
        return res.status(400).json({ message: msg });
      }
    }

    // Best-effort persistence (don't block email delivery if DB write fails)
    const defaultDrop = normalizedType === "webdev"
      ? "Web Development"
      : normalizedType === "solar"
        ? "Solar Panel Installation"
        : normalizedType === "psychic"
          ? "Astrobhai Psychic Chat"
          : normalizedType === "hotel"
            ? "Hotel Booking"
            : undefined;

    const displayDrop = cleanDrop || defaultDrop;

    Enquiry.create({
      enquiryType: normalizedType,
      name: cleanName,
      phone: cleanPhone || undefined,
      email: cleanEmail || undefined,
      pickup: cleanPickup || undefined,
      drop: displayDrop,
      date: cleanDate || undefined,
      time: cleanTime || undefined,
      tripType: cleanTripType || undefined,
      vehicle: cleanVehicle || undefined,
      passengers: cleanPassengers || undefined,
      message: cleanMessage || undefined,
      officeLocation: cleanOfficeLocation || (normalizedType !== "car" ? "Lucknow, Uttar Pradesh, India" : undefined),
      website: cleanWebsite || undefined,
      budget: cleanBudget || undefined,
      timeline: cleanTimeline || undefined,
      sourceUrl: cleanSourceUrl || undefined,
      meta: {
        ip: req.ip,
        userAgent: req.get("user-agent") || undefined,
        referer: req.get("referer") || undefined,
      },
    }).catch((err) => {
      console.error("Enquiry DB save failed", {
        message: err?.message,
      });
    });

    const mailer = getMailer();
    const from = mailer.defaultFrom;
    const to = "himanshu@aheadterra.com";

    const subject = normalizedType === "webdev"
      ? `New Web Development Enquiry — ${cleanName} (${cleanPhone})`
      : normalizedType === "solar"
        ? `New Solar Panel Enquiry — ${cleanName} (${cleanPhone})`
        : normalizedType === "psychic"
          ? `New Psychic Chat (Astrobhai) — ${cleanName} (${cleanEmail})`
          : normalizedType === "hotel"
            ? `New Hotel Booking Request — ${cleanName} (${cleanPhone})`
            : `New Car Service Enquiry — ${cleanName} (${cleanPhone})`;

    const textLines = normalizedType === "webdev"
      ? [
          "New web development enquiry:",
          "",
          `Name: ${cleanName}`,
          `Phone/WhatsApp: ${cleanPhone}`,
          cleanEmail ? `Email: ${cleanEmail}` : "Email: (not provided)",
          cleanOfficeLocation ? `Office/base: ${cleanOfficeLocation}` : null,
          cleanWebsite ? `Website: ${cleanWebsite}` : null,
          cleanBudget ? `Budget: ${cleanBudget}` : null,
          cleanTimeline ? `Timeline: ${cleanTimeline}` : null,
          "",
          `Requirement: ${cleanMessage}`,
          "",
          cleanSourceUrl ? `Source: ${cleanSourceUrl}` : null,
        ].filter(Boolean)
      : normalizedType === "solar"
        ? [
            "New solar panel enquiry:",
            "",
            `Name: ${cleanName}`,
            `Phone/WhatsApp: ${cleanPhone}`,
            cleanEmail ? `Email: ${cleanEmail}` : "Email: (not provided)",
            cleanOfficeLocation ? `Office/base: ${cleanOfficeLocation}` : null,
            cleanPickup ? `Site address: ${cleanPickup}` : null,
            cleanBudget ? `Budget: ${cleanBudget}` : null,
            cleanTimeline ? `Timeline: ${cleanTimeline}` : null,
            "",
            `Requirement: ${cleanMessage}`,
            "",
            cleanSourceUrl ? `Source: ${cleanSourceUrl}` : null,
          ].filter(Boolean)
        : normalizedType === "psychic"
          ? [
              "New psychic chat lead (Astrobhai):",
              "",
              `Name: ${cleanName}`,
              cleanPhone ? `Phone/WhatsApp: ${cleanPhone}` : "Phone/WhatsApp: (not provided)",
              `Email: ${cleanEmail}`,
              "",
              `Question: ${cleanMessage}`,
              "",
              cleanSourceUrl ? `Source: ${cleanSourceUrl}` : null,
            ].filter(Boolean)
          : normalizedType === "hotel"
            ? [
                "New hotel booking request:",
                "",
                `Name: ${cleanName}`,
                `Phone/WhatsApp: ${cleanPhone}`,
                cleanEmail ? `Email: ${cleanEmail}` : "Email: (not provided)",
                cleanTimeline ? `Check-in: ${cleanTimeline}` : null,
                cleanBudget ? `Budget: ${cleanBudget}` : null,
                "",
                `Details: ${cleanMessage}`,
                "",
                cleanSourceUrl ? `Source: ${cleanSourceUrl}` : null,
              ].filter(Boolean)
      : [
          "New private car service enquiry:",
          "",
          `Name: ${cleanName}`,
          `Phone/WhatsApp: ${cleanPhone}`,
          cleanEmail ? `Email: ${cleanEmail}` : "Email: (not provided)",
          cleanTripType ? `Trip type: ${cleanTripType}` : null,
          cleanVehicle ? `Vehicle: ${cleanVehicle}` : null,
          cleanPickup ? `Pickup: ${cleanPickup}` : null,
          `Drop: ${displayDrop || "(not provided)"}`,
          cleanDate ? `Date: ${cleanDate}` : null,
          cleanTime ? `Time: ${cleanTime}` : null,
          cleanPassengers ? `Passengers: ${cleanPassengers}` : null,
          "",
          cleanMessage ? `Message: ${cleanMessage}` : "Message: (not provided)",
          "",
          cleanSourceUrl ? `Source: ${cleanSourceUrl}` : null,
        ].filter(Boolean);

    const html = normalizedType === "webdev"
      ? `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2a44;">
        <h2 style="margin: 0 0 12px 0;">New web development enquiry</h2>
        <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
          <tr><td style="font-weight: 700; width: 160px;">Name</td><td>${escapeHtml(cleanName)}</td></tr>
          <tr><td style="font-weight: 700;">Phone/WhatsApp</td><td>${escapeHtml(cleanPhone)}</td></tr>
          <tr><td style="font-weight: 700;">Email</td><td>${escapeHtml(cleanEmail || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Office/base</td><td>${escapeHtml(cleanOfficeLocation || "Lucknow, Uttar Pradesh, India")}</td></tr>
          <tr><td style="font-weight: 700;">Website</td><td>${escapeHtml(cleanWebsite || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Budget</td><td>${escapeHtml(cleanBudget || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Timeline</td><td>${escapeHtml(cleanTimeline || "(not provided)")}</td></tr>
        </table>
        <div style="margin-top: 14px;">
          <div style="font-weight: 700; margin-bottom: 6px;">Requirement</div>
          <div style="white-space: pre-wrap; background: #f5f5f5; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${escapeHtml(cleanMessage)}</div>
        </div>
        ${cleanSourceUrl ? `<p style="margin-top: 12px; color: #4a6071;">Source: <a href="${escapeHtml(cleanSourceUrl)}">${escapeHtml(cleanSourceUrl)}</a></p>` : ""}
      </div>
    `
      : normalizedType === "solar"
        ? `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2a44;">
        <h2 style="margin: 0 0 12px 0;">New solar panel enquiry</h2>
        <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
          <tr><td style="font-weight: 700; width: 160px;">Name</td><td>${escapeHtml(cleanName)}</td></tr>
          <tr><td style="font-weight: 700;">Phone/WhatsApp</td><td>${escapeHtml(cleanPhone)}</td></tr>
          <tr><td style="font-weight: 700;">Email</td><td>${escapeHtml(cleanEmail || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Office/base</td><td>${escapeHtml(cleanOfficeLocation || "Lucknow, Uttar Pradesh, India")}</td></tr>
          <tr><td style="font-weight: 700;">Site address</td><td>${escapeHtml(cleanPickup || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Budget</td><td>${escapeHtml(cleanBudget || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Timeline</td><td>${escapeHtml(cleanTimeline || "(not provided)")}</td></tr>
        </table>
        <div style="margin-top: 14px;">
          <div style="font-weight: 700; margin-bottom: 6px;">Requirement</div>
          <div style="white-space: pre-wrap; background: #f5f5f5; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${escapeHtml(cleanMessage)}</div>
        </div>
        ${cleanSourceUrl ? `<p style="margin-top: 12px; color: #4a6071;">Source: <a href="${escapeHtml(cleanSourceUrl)}">${escapeHtml(cleanSourceUrl)}</a></p>` : ""}
      </div>
    `
        : normalizedType === "psychic"
          ? `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2a44;">
        <h2 style="margin: 0 0 12px 0;">New psychic chat lead (Astrobhai)</h2>
        <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
          <tr><td style="font-weight: 700; width: 160px;">Name</td><td>${escapeHtml(cleanName)}</td></tr>
          <tr><td style="font-weight: 700;">Email</td><td>${escapeHtml(cleanEmail)}</td></tr>
          <tr><td style="font-weight: 700;">Phone/WhatsApp</td><td>${escapeHtml(cleanPhone || "(not provided)")}</td></tr>
        </table>
        <div style="margin-top: 14px;">
          <div style="font-weight: 700; margin-bottom: 6px;">Question</div>
          <div style="white-space: pre-wrap; background: #f5f5f5; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${escapeHtml(cleanMessage)}</div>
        </div>
        ${cleanSourceUrl ? `<p style="margin-top: 12px; color: #4a6071;">Source: <a href="${escapeHtml(cleanSourceUrl)}">${escapeHtml(cleanSourceUrl)}</a></p>` : ""}
      </div>
    `
        : normalizedType === "hotel"
          ? `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2a44;">
        <h2 style="margin: 0 0 12px 0;">New hotel booking request</h2>
        <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
          <tr><td style="font-weight: 700; width: 160px;">Name</td><td>${escapeHtml(cleanName)}</td></tr>
          <tr><td style="font-weight: 700;">Phone/WhatsApp</td><td>${escapeHtml(cleanPhone)}</td></tr>
          <tr><td style="font-weight: 700;">Email</td><td>${escapeHtml(cleanEmail || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Check-in</td><td>${escapeHtml(cleanTimeline || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Budget</td><td>${escapeHtml(cleanBudget || "(not provided)")}</td></tr>
        </table>
        <div style="margin-top: 14px;">
          <div style="font-weight: 700; margin-bottom: 6px;">Details</div>
          <div style="white-space: pre-wrap; background: #f5f5f5; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${escapeHtml(cleanMessage)}</div>
        </div>
        ${cleanSourceUrl ? `<p style="margin-top: 12px; color: #4a6071;">Source: <a href="${escapeHtml(cleanSourceUrl)}">${escapeHtml(cleanSourceUrl)}</a></p>` : ""}
      </div>
    `
      : `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2a44;">
        <h2 style="margin: 0 0 12px 0;">New private car service enquiry</h2>
        <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
          <tr><td style="font-weight: 700; width: 160px;">Name</td><td>${escapeHtml(cleanName)}</td></tr>
          <tr><td style="font-weight: 700;">Phone/WhatsApp</td><td>${escapeHtml(cleanPhone)}</td></tr>
          <tr><td style="font-weight: 700;">Email</td><td>${escapeHtml(cleanEmail || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Trip type</td><td>${escapeHtml(cleanTripType || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Vehicle</td><td>${escapeHtml(cleanVehicle || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Pickup</td><td>${escapeHtml(cleanPickup || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Drop</td><td>${escapeHtml(displayDrop || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Date</td><td>${escapeHtml(cleanDate || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Time</td><td>${escapeHtml(cleanTime || "(not provided)")}</td></tr>
          <tr><td style="font-weight: 700;">Passengers</td><td>${escapeHtml(cleanPassengers || "(not provided)")}</td></tr>
        </table>
        <div style="margin-top: 14px;">
          <div style="font-weight: 700; margin-bottom: 6px;">Message</div>
          <div style="white-space: pre-wrap; background: #f5f5f5; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${escapeHtml(cleanMessage || "(not provided)")}</div>
        </div>
        ${cleanSourceUrl ? `<p style="margin-top: 12px; color: #4a6071;">Source: <a href="${escapeHtml(cleanSourceUrl)}">${escapeHtml(cleanSourceUrl)}</a></p>` : ""}
      </div>
    `;

    const mailPayload = {
      from,
      to,
      cc: "himanshu.inperson@gmail.com",
      subject,
      text: textLines.join("\n"),
      html,
    };

    if (cleanEmail) {
      mailPayload.replyTo = cleanEmail;
    }

    await mailer.sendMail(mailPayload);

    if (cleanEmail) {
      const isHotelConfirmation = normalizedType === "hotel";
      const isPsychicConfirmation = normalizedType === "psychic";
      const isWebDevConfirmation = normalizedType === "webdev";

      const customerSubject = isWebDevConfirmation
        ? "Thanks — we received your web development enquiry"
        : isPsychicConfirmation
          ? "Thanks — we received your question"
          : isHotelConfirmation
            ? "Thanks — we received your hotel booking request"
            : "Thanks — we received your booking enquiry";

      const customerTextLines = isHotelConfirmation
        ? [
            `Hi ${cleanName},`,
            "",
            "Thanks for your request. We have received your hotel booking requirement and will contact you soon on WhatsApp/call.",
            "",
            "Your details:",
            cleanTimeline ? `Check-in: ${cleanTimeline}` : null,
            cleanBudget ? `Budget: ${cleanBudget}` : null,
            cleanMessage ? `Details: ${cleanMessage}` : null,
            "",
            "Contact Himanshu Tiwari:",
            "WhatsApp: +91 9336254564",
            "Email: himanshu@aheadterra.com",
            cleanSourceUrl ? `Page: ${cleanSourceUrl}` : null,
            "",
            "— AheadTerra",
          ].filter(Boolean)
        : [
            `Hi ${cleanName},`,
            "",
            "Thanks for your enquiry. We have received your booking request and will contact you soon on WhatsApp/call.",
            "",
            "Your details:",
            cleanTripType ? `Trip type: ${cleanTripType}` : null,
            cleanVehicle ? `Vehicle: ${cleanVehicle}` : null,
            cleanPickup ? `Pickup: ${cleanPickup}` : null,
            displayDrop ? `Drop: ${displayDrop}` : null,
            cleanDate ? `Date: ${cleanDate}` : null,
            cleanTime ? `Time: ${cleanTime}` : null,
            cleanPassengers ? `Passengers: ${cleanPassengers}` : null,
            cleanMessage ? `Notes: ${cleanMessage}` : null,
            "",
            "Contact Himanshu Tiwari:",
            "WhatsApp: +91 9336254564",
            "Email: himanshu@aheadterra.com",
            cleanSourceUrl ? `Page: ${cleanSourceUrl}` : null,
            "",
            "— AheadTerra",
          ].filter(Boolean);

      const customerHtml = isHotelConfirmation
        ? `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2a44;">
          <h2 style="margin: 0 0 10px 0;">Thanks — we received your hotel booking request</h2>
          <p style="margin: 0 0 10px 0;">Hi ${escapeHtml(cleanName)},</p>
          <p style="margin: 0 0 12px 0;">Thanks for your request. We have received your hotel booking requirement and will contact you soon on WhatsApp/call.</p>
          <div style="background: #f4f8ff; border: 1px solid #d9e8ff; border-radius: 10px; padding: 12px 12px;">
            <div style="font-weight: 700; margin-bottom: 8px;">Your details</div>
            <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
              <tr><td style="font-weight: 700; width: 160px;">Check-in</td><td>${escapeHtml(cleanTimeline || "(not provided)")}</td></tr>
              <tr><td style="font-weight: 700;">Budget</td><td>${escapeHtml(cleanBudget || "(not provided)")}</td></tr>
            </table>
            <div style="margin-top: 10px;">
              <div style="font-weight: 700; margin-bottom: 6px;">Details</div>
              <div style="white-space: pre-wrap; background: #ffffff; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${escapeHtml(
                cleanMessage || "(not provided)"
              )}</div>
            </div>
          </div>

          <div style="margin-top: 12px;">
            <div style="font-weight: 700; margin-bottom: 6px;">Contact</div>
            <div>Himanshu Tiwari</div>
            <div>WhatsApp: <a href="https://wa.me/919336254564" style="color: #0d47a1;">+91 9336254564</a></div>
            <div>Email: <a href="mailto:himanshu@aheadterra.com" style="color: #0d47a1;">himanshu@aheadterra.com</a></div>
          </div>
          ${cleanSourceUrl ? `<p style="margin-top: 12px; color: #4a6071;">Page: <a href="${escapeHtml(cleanSourceUrl)}">${escapeHtml(cleanSourceUrl)}</a></p>` : ""}
          <p style="margin-top: 14px; color: #4a6071;">— AheadTerra</p>
        </div>
      `
        : `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2a44;">
          <h2 style="margin: 0 0 10px 0;">Thanks — we received your booking enquiry</h2>
          <p style="margin: 0 0 10px 0;">Hi ${escapeHtml(cleanName)},</p>
          <p style="margin: 0 0 12px 0;">Thanks for your enquiry. We have received your booking request and will contact you soon on WhatsApp/call.</p>
          <div style="background: #f4f8ff; border: 1px solid #d9e8ff; border-radius: 10px; padding: 12px 12px;">
            <div style="font-weight: 700; margin-bottom: 8px;">Your details</div>
            <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
              <tr><td style="font-weight: 700; width: 160px;">Trip type</td><td>${escapeHtml(cleanTripType || "(not provided)")}</td></tr>
              <tr><td style="font-weight: 700;">Vehicle</td><td>${escapeHtml(cleanVehicle || "(not provided)")}</td></tr>
              <tr><td style="font-weight: 700;">Pickup</td><td>${escapeHtml(cleanPickup || "(not provided)")}</td></tr>
              <tr><td style="font-weight: 700;">Drop</td><td>${escapeHtml(displayDrop || "(not provided)")}</td></tr>
              <tr><td style="font-weight: 700;">Date</td><td>${escapeHtml(cleanDate || "(not provided)")}</td></tr>
              <tr><td style="font-weight: 700;">Time</td><td>${escapeHtml(cleanTime || "(not provided)")}</td></tr>
              <tr><td style="font-weight: 700;">Passengers</td><td>${escapeHtml(cleanPassengers || "(not provided)")}</td></tr>
            </table>
            <div style="margin-top: 10px;">
              <div style="font-weight: 700; margin-bottom: 6px;">Notes</div>
              <div style="white-space: pre-wrap; background: #ffffff; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${escapeHtml(
                cleanMessage || "(not provided)"
              )}</div>
            </div>
          </div>

          <div style="margin-top: 12px;">
            <div style="font-weight: 700; margin-bottom: 6px;">Contact</div>
            <div>Himanshu Tiwari</div>
            <div>WhatsApp: <a href="https://wa.me/919336254564" style="color: #0d47a1;">+91 9336254564</a></div>
            <div>Email: <a href="mailto:himanshu@aheadterra.com" style="color: #0d47a1;">himanshu@aheadterra.com</a></div>
          </div>
          ${cleanSourceUrl ? `<p style="margin-top: 12px; color: #4a6071;">Page: <a href="${escapeHtml(cleanSourceUrl)}">${escapeHtml(cleanSourceUrl)}</a></p>` : ""}
          <p style="margin-top: 14px; color: #4a6071;">— AheadTerra</p>
        </div>
      `;

      try {
        await mailer.sendMail({
          from,
          to: cleanEmail,
          subject: customerSubject,
          text: customerTextLines.join("\n"),
          html: customerHtml,
          replyTo: "himanshu@aheadterra.com",
        });
      } catch (err) {
        console.error("Customer confirmation email failed", {
          message: err?.message,
          code: err?.code,
        });
      }
    }

    notifyEnquiryOnWhatsApp({
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      tripType: cleanTripType,
      vehicle: cleanVehicle,
      pickup: cleanPickup,
      drop: displayDrop,
      date: cleanDate,
      time: cleanTime,
      passengers: cleanPassengers,
      message: cleanMessage,
      sourceUrl: cleanSourceUrl,
    }).catch((err) => {
      console.error("WhatsApp notification failed", {
        message: err?.message,
      });
    });

    const responseMessage = normalizedType === "psychic"
      ? "Thanks! Your enquiry was sent. I will reply on WhatsApp or email ASAP"
      : "Thanks! Your enquiry was sent. I will reply on WhatsApp or email ASAP.";

    return res.json({ message: responseMessage });
  } catch (err) {
    if (err?.message?.includes("SMTP credentials")) {
      const error = new Error("Email delivery is not configured on the server yet.");
      error.status = 503;
      return next(error);
    }
    return next(err);
  }
});

/**
 * @swagger
 * /api/enquiries/admin:
 *   get:
 *     summary: List stored enquiries (admin only)
 *     description: Returns stored booking enquiries for admin review.
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: skip
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Enquiries returned.
 */
router.get("/admin", requireAuth, requireRole("useradmin"), async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const skip = Math.max(parseInt(req.query.skip, 10) || 0, 0);

    const [enquiries, total] = await Promise.all([
      Enquiry.find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Enquiry.countDocuments({}),
    ]);

    return res.json({ enquiries, total, limit, skip });
  } catch (err) {
    return next(err);
  }
});

export default router;
