import express from "express";
import Stripe from "stripe";

const router = express.Router();

const USD_TO_INR = 95;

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
    const finalAmount = normalizedCurrency === "inr" ? normalizedUsd * USD_TO_INR : normalizedUsd;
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
