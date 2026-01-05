import express from "express";
import rateLimit from "express-rate-limit";
import crypto from "crypto";
import Feedback from "../models/Feedback.js";
import FeedbackVerification from "../models/FeedbackVerification.js";
import { sendFeedbackCode } from "../utils/mailer.js";

const router = express.Router();

const submissionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

const verificationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

function normalizeMessage(message) {
  return (message || "").replace(/\s+/g, " ").trim();
}

function normalizeEmail(email) {
  return (email || "").trim().toLowerCase();
}

function hashIp(rawIp) {
  return crypto.createHash("sha256").update(rawIp).digest("hex");
}

function hashCode(email, code) {
  return crypto.createHash("sha256").update(`${email}:${code}`).digest("hex");
}

function extractRawIp(req) {
  return (
    req.headers["x-forwarded-for"]?.toString().split(",")[0].trim() ||
    req.ip ||
    req.connection?.remoteAddress ||
    "unknown"
  );
}

router.post("/request", submissionLimiter, async (req, res, next) => {
  try {
    const { message, email, honeypot } = req.body || {};

    if (honeypot && honeypot.trim()) {
      return res.status(204).end();
    }

    const trimmedMessage = normalizeMessage(message);
    if (!trimmedMessage) {
      return res.status(400).json({ message: "Message is required." });
    }
    if (trimmedMessage.length < 10) {
      return res.status(400).json({ message: "Please share at least a short sentence." });
    }
    if (trimmedMessage.length > 2000) {
      return res.status(400).json({ message: "Message is too long (2000 character limit)." });
    }

    if (/https?:\/\//i.test(trimmedMessage) && trimmedMessage.length < 120) {
      return res.status(400).json({ message: "Links are not accepted in short messages." });
    }

    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }

    const rawIp = extractRawIp(req);

    const ipHash = hashIp(rawIp);
    const userAgent = req.get("user-agent")?.slice(0, 512);

    const existingFeedback = await Feedback.findOne({ contact: normalizedEmail }).sort({ createdAt: -1 }).lean();
    if (existingFeedback && Date.now() - new Date(existingFeedback.createdAt).getTime() < 2 * 60 * 1000) {
      return res.status(429).json({ message: "Thanks! Please wait a bit before sending another note." });
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = hashCode(normalizedEmail, code);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await FeedbackVerification.findOneAndUpdate(
      { email: normalizedEmail },
      {
        message: trimmedMessage,
        codeHash,
        expiresAt,
        attempts: 0,
        ipHash,
        userAgent,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await sendFeedbackCode({ to: normalizedEmail, code });

    return res.status(200).json({ message: "Verification code sent to your email." });
  } catch (error) {
    return next(error);
  }
});

router.post("/verify", verificationLimiter, async (req, res, next) => {
  try {
    const { email, code } = req.body || {};

    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: "Please provide the same email you used before." });
    }

    const trimmedCode = (code || "").trim();
    if (!/^[0-9]{6}$/.test(trimmedCode)) {
      return res.status(400).json({ message: "Enter the 6-digit code from your email." });
    }

    const record = await FeedbackVerification.findOne({ email: normalizedEmail });
    if (!record) {
      return res.status(404).json({ message: "No pending verification found. Please request a new code." });
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await FeedbackVerification.deleteOne({ _id: record._id });
      return res.status(410).json({ message: "That code expired. Please request a new one." });
    }

    const hashedAttempt = hashCode(normalizedEmail, trimmedCode);
    if (hashedAttempt !== record.codeHash) {
      const attempts = (record.attempts || 0) + 1;
      if (attempts >= 5) {
        await FeedbackVerification.deleteOne({ _id: record._id });
        return res.status(429).json({ message: "Too many incorrect attempts. Please start again." });
      }
      await FeedbackVerification.updateOne({ _id: record._id }, { attempts });
      return res.status(400).json({ message: "That code was incorrect. Please try again." });
    }

    await Feedback.create({
      message: record.message,
      contact: normalizedEmail,
      ipHash: record.ipHash,
      userAgent: record.userAgent,
    });

    await FeedbackVerification.deleteOne({ _id: record._id });

    return res.status(201).json({ message: "Feedback delivered. Thank you!" });
  } catch (error) {
    return next(error);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const accessToken = process.env.FEEDBACK_ACCESS_TOKEN;
    if (!accessToken) {
      return res.status(501).json({ message: "Feedback viewer is not configured." });
    }
    const supplied = req.get("x-feedback-token");
    if (!supplied || supplied !== accessToken) {
      return res.status(401).json({ message: "Unauthorized." });
    }

    const limit = Math.min(Number.parseInt(req.query.limit, 10) || 50, 200);
    const feedbacks = await Feedback.find({}, { message: 1, contact: 1, createdAt: 1 })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.json({ data: feedbacks });
  } catch (error) {
    return next(error);
  }
});

export default router;
