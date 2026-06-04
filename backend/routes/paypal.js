import express from "express";
import fetch from "node-fetch";
import TarotSession from "../models/TarotSession.js";
import { generateReferenceId, normalizeIncomingReference } from "../utils/referenceId.js";

const router = express.Router();

const PAYPAL_MODE = (process.env.PAYPAL_MODE || "live").toLowerCase();
const PAYPAL_CLIENT_ID =
  PAYPAL_MODE === "live"
    ? process.env.PAYPAL_LIVE_CLIENT_ID || process.env.PAYPAL_SANDBOX_CLIENT_ID
    : process.env.PAYPAL_SANDBOX_CLIENT_ID || process.env.PAYPAL_LIVE_CLIENT_ID;
const PAYPAL_SECRET =
  PAYPAL_MODE === "live"
    ? process.env.PAYPAL_LIVE_SECRET || process.env.PAYPAL_SANDBOX_SECRET
    : process.env.PAYPAL_SANDBOX_SECRET || process.env.PAYPAL_LIVE_SECRET;
const PAYPAL_API_BASE = PAYPAL_MODE === "live"
  ? "https://api.paypal.com"
  : "https://api.sandbox.paypal.com";

async function getAccessToken() {
  const credentials = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString("base64");
  const response = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || "Failed to get PayPal access token.");
  }
  return data.access_token;
}

router.post('/order', async (req, res) => {
  try {
    const body = req.body;
    const referenceId =
      normalizeIncomingReference(body?.ref, { prefix: "ATP" }) ||
      generateReferenceId({ prefix: "ATP", name: body?.customerName || "" });
    const accessToken = await getAccessToken();

    const response = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        intent: body.intent || "CAPTURE",
        purchase_units: [
          {
            amount: {
              currency_code: body.currency || "USD",
              value: body.amount || "50.00",
            },
            description: body.description || "Consultation fee",
            custom_id: referenceId,
          },
        ],
        application_context: {
          user_action: "PAY_NOW",
          return_url: body.returnUrl,
          cancel_url: body.cancelUrl,
          brand_name: "AheadTerra",
          shipping_preference: "NO_SHIPPING",
        },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("PayPal order creation error:", data);
      return res.status(response.status).json({ error: data.message || "Failed to create PayPal order." });
    }
    res.json({ id: data.id, status: data.status, links: data.links, referenceId });
  } catch (error) {
    console.error("PayPal API error:", error);
    res.status(500).json({ error: error.message || "Unexpected PayPal error." });
  }
});

router.post('/order/:orderId/capture', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { spreadType, customerEmail, userId, metadata } = req.body || {};
    const accessToken = await getAccessToken();

    const response = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders/${orderId}/capture`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("PayPal order capture error:", data);
      return res.status(response.status).json({ error: data.message || "Failed to capture PayPal order." });
    }

    const referenceId =
      data?.purchase_units?.[0]?.custom_id ||
      normalizeIncomingReference(req.body?.ref, { prefix: "ATP" }) ||
      "";

    if (spreadType === "tarot-full") {
      try {
        const session = await TarotSession.findOneAndUpdate(
          { orderId },
          {
            spreadType: "full",
            email: customerEmail,
            userId,
            orderId,
            paymentStatus: "paid",
            metadata,
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        return res.json({ ...data, tarotSessionId: session.id, referenceId });
      } catch (sessionError) {
        console.error("Tarot session upsert failed:", sessionError);
        return res.status(500).json({ error: "Payment captured, but tarot session could not be created. Please contact support." });
      }
    }

    res.json({ ...data, referenceId });
  } catch (error) {
    console.error("PayPal capture API error:", error);
    res.status(500).json({ error: error.message || "Unexpected PayPal capture error." });
  }
});

router.get('/order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!orderId) {
      return res.status(400).json({ error: "Missing PayPal order ID." });
    }

    const accessToken = await getAccessToken();
    const response = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders/${orderId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    const raw = await response.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }

    const debugId =
      response.headers.get("paypal-debug-id") ||
      data?.debug_id ||
      "";

    if (!response.ok || !data) {
      return res.status(response.status || 500).json({
        error: data?.message || "Failed to fetch PayPal order diagnostics.",
        details: data?.details || [],
        debugId,
      });
    }

    return res.json({
      ok: true,
      orderId: data.id,
      status: data.status,
      intent: data.intent,
      createTime: data.create_time,
      updateTime: data.update_time,
      payer: data.payer || null,
      purchaseUnits: data.purchase_units || [],
      paymentSource: data.payment_source || null,
      debugId,
      links: data.links || [],
    });
  } catch (error) {
    console.error("PayPal order diagnostics error:", error);
    return res.status(500).json({ error: error.message || "Unexpected PayPal diagnostics error." });
  }
});

export default router;
