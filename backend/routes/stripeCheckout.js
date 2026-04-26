import express from "express";
import Stripe from "stripe";

const router = express.Router();

const USD_TO_INR_FALLBACK = 95;
const FX_CACHE_TTL_MS = 60 * 60 * 1000;
let cachedUsdToInrRate = USD_TO_INR_FALLBACK;
let cachedUsdToInrAt = 0;

async function getUsdToInrRate() {
  const now = Date.now();
  if (now - cachedUsdToInrAt < FX_CACHE_TTL_MS) return cachedUsdToInrRate;

  try {
    const response = await fetch("https://api.frankfurter.app/latest?from=USD");
    if (!response.ok) return cachedUsdToInrRate;
    const data = await response.json();
    const parsed = Number(data?.rates?.INR);
    if (!Number.isFinite(parsed) || parsed <= 0) return cachedUsdToInrRate;
    cachedUsdToInrRate = parsed;
    cachedUsdToInrAt = now;
    return parsed;
  } catch {
    return cachedUsdToInrRate;
  }
}

function normalizeCurrency(raw) {
  const value = String(raw || "usd").toLowerCase();
  return value === "inr" ? "inr" : "usd";
}

function normalizeUsdAmount(raw) {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return 21;
  return Math.round(parsed);
}

router.post("/stripe-checkout", async (req, res) => {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return res.status(500).json({ message: "Stripe is not configured on server." });
    }

    const stripe = new Stripe(secretKey);
    const {
      amountUsd,
      currency,
      ref,
      source,
      title,
      customerName,
    } = req.body || {};

    const normalizedUsd = normalizeUsdAmount(amountUsd);
    const normalizedCurrency = normalizeCurrency(currency);
    const usdToInrRate = await getUsdToInrRate();
    const finalAmount = normalizedCurrency === "inr" ? normalizedUsd * usdToInrRate : normalizedUsd;
    const unitAmount = Math.round(finalAmount * 100);

    const frontendBaseUrl =
      process.env.FRONTEND_BASE_URL ||
      process.env.NEXT_PUBLIC_FRONTEND_URL ||
      "https://aheadterra.com";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: normalizedCurrency,
            product_data: {
              name: title || "Astrology Consultation",
              description: `Ref: ${ref || "AT-UNKNOWN"}`,
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      success_url: `${frontendBaseUrl}/pay/success?ref=${encodeURIComponent(ref || "AT-UNKNOWN")}&source=${encodeURIComponent(
        source || "homepage_intake"
      )}`,
      cancel_url: `${frontendBaseUrl}/pay/checkout?amount=${normalizedUsd}&ref=${encodeURIComponent(
        ref || "AT-UNKNOWN"
      )}&source=${encodeURIComponent(source || "homepage_intake")}&title=${encodeURIComponent(
        title || "Consultation"
      )}`,
      customer_creation: "always",
      billing_address_collection: "auto",
      metadata: {
        ref: ref || "AT-UNKNOWN",
        source: source || "homepage_intake",
        title: title || "Consultation",
        customerName: customerName || "",
        amountUsd: String(normalizedUsd),
      },
    });

    return res.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout session error", error);
    return res.status(500).json({ message: "Unable to create card checkout session." });
  }
});

export default router;
