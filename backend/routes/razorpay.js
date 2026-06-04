import crypto from "crypto";
import express from "express";
import Razorpay from "razorpay";
import { generateReferenceId, normalizeIncomingReference } from "../utils/referenceId.js";

const router = express.Router();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

function getClient() {
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    return null;
  }
  return new Razorpay({
    key_id: RAZORPAY_KEY_ID,
    key_secret: RAZORPAY_KEY_SECRET,
  });
}

router.post("/order", async (req, res) => {
  try {
    const client = getClient();
    if (!client) {
      return res.status(503).json({ error: "Razorpay is not configured on server." });
    }

    const { amount, currency, ref, source, title } = req.body || {};
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: "Invalid amount for Razorpay order." });
    }

    const normalizedCurrency = String(currency || "USD").toUpperCase();
    const supportedCurrencies = new Set(["USD", "INR", "EUR", "GBP", "AED", "CAD", "SGD"]);
    if (!supportedCurrencies.has(normalizedCurrency)) {
      return res.status(400).json({ error: `Unsupported currency: ${normalizedCurrency}` });
    }

    const amountMinorUnit = Math.round(parsedAmount * 100);
    const referenceId =
      normalizeIncomingReference(ref, { prefix: "ATR" }) ||
      generateReferenceId({ prefix: "ATR", name: String(title || "") });
    const safeReceipt = referenceId.replace(/[^A-Z0-9-]/g, "").slice(0, 40);

    const order = await client.orders.create({
      amount: amountMinorUnit,
      currency: normalizedCurrency,
      receipt: safeReceipt,
      notes: {
        ref: referenceId,
        source: String(source || "homepage_intake"),
        title: String(title || "Consultation"),
      },
    });

    return res.json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID,
      referenceId,
    });
  } catch (error) {
    console.error("Razorpay order creation failed:", error);
    return res.status(500).json({ error: error?.message || "Unable to create Razorpay order." });
  }
});

router.post("/verify", (req, res) => {
  try {
    if (!RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ error: "Razorpay is not configured on server." });
    }

    const {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    } = req.body || {};

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ error: "Missing Razorpay payment verification fields." });
    }

    const digest = crypto
      .createHmac("sha256", RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    if (digest !== signature) {
      return res.status(400).json({ error: "Invalid payment signature." });
    }

    return res.json({ ok: true });
  } catch (error) {
    console.error("Razorpay verification failed:", error);
    return res.status(500).json({ error: "Unable to verify payment." });
  }
});

export default router;
