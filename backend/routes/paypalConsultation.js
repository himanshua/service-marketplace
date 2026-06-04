import express from "express";
import rateLimit from "express-rate-limit";
import PaypalConsultation from "../models/PaypalConsultation.js";
import { sendPaypalConsultationEmail } from "../utils/mailer.js";

const router = express.Router();

const enquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

router.post("/", enquiryLimiter, async (req, res, next) => {
  try {
    const {
      paymentDate,
      paymentMethod,
      name,
      email,
      birthDate,
      birthTime,
      birthPlace,
      questions,
      sourceUrl,
    } = req.body || {};

    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim();
    const cleanBirthPlace = String(birthPlace || "").trim();
    const cleanQuestions = String(questions || "").trim();
    const cleanSourceUrl = String(sourceUrl || "").trim();
    const cleanPaymentMethod = String(paymentMethod || "paypal").trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ message: "Please add your name." });
    }

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ message: "Please add a valid email address." });
    }

    if (!cleanQuestions || cleanQuestions.length < 10) {
      return res.status(400).json({ message: "Please write your question (at least 10 characters)." });
    }

    PaypalConsultation.create({
      paymentDate,
      paymentMethod: cleanPaymentMethod,
      name: cleanName,
      email: cleanEmail,
      birthDate,
      birthTime,
      birthPlace: cleanBirthPlace,
      questions: cleanQuestions,
      sourceUrl: cleanSourceUrl,
      meta: {
        ip: req.ip,
        userAgent: req.get("user-agent") || undefined,
        referer: req.get("referer") || undefined,
      },
    }).catch((err) => {
      console.error("PaypalConsultation DB save failed", {
        message: err?.message,
      });
    });

    await sendPaypalConsultationEmail({
      paymentDate,
      paymentMethod: cleanPaymentMethod,
      name: cleanName,
      email: cleanEmail,
      birthDate,
      birthTime,
      birthPlace: cleanBirthPlace,
      questions: cleanQuestions,
      sourceUrl: cleanSourceUrl,
    });

    return res.json({ message: "Thanks! Your consultation details have been received. I will reply by email." });
  } catch (err) {
    if (err?.message?.includes("SMTP credentials")) {
      const error = new Error("Email delivery is not configured on the server yet.");
      error.status = 503;
      return next(error);
    }
    return next(err);
  }
});

export default router;
