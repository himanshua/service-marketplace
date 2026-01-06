import express from "express";
import TarotCard from "../models/TarotCard.js";
import TarotSession from "../models/TarotSession.js";
import { ensureTarotDeckSeeded } from "../utils/tarotSeed.js";
import { ensureCardImageUrl } from "../utils/tarotImages.js";
import { getInterpretationTranslations } from "../utils/tarotTranslations.js";

const monthWordMap = {
  2: "two",
  3: "three",
  4: "four",
  5: "five",
  6: "six",
};

function sanitizeInterpretationBase(text) {
  if (!text) return "";
  const trimmed = text.trim();
  if (!trimmed) return "";
  return trimmed.replace(/[.!?]+$/u, "");
}

function lowercaseFirst(text) {
  if (!text) return "";
  return text.charAt(0).toLowerCase() + text.slice(1);
}

const leadTemplates = [
  (phrase) => `This moment invites you to ${phrase}.`,
  (phrase) => `You are encouraged to ${phrase}.`,
  (phrase) => `You will benefit when you ${phrase}.`,
  (phrase) => `You can regain balance if you ${phrase}.`,
];

function buildGuidedInterpretation(baseText) {
  const sanitized = sanitizeInterpretationBase(baseText);
  if (!sanitized) return "";
  const lowerFirst = lowercaseFirst(sanitized);
  const normalized = lowerFirst.startsWith("to ") ? lowerFirst.slice(3) : lowerFirst;
  const templateIndex = Math.floor(Math.random() * leadTemplates.length);
  const leadSentence = leadTemplates[templateIndex](normalized);
  const monthEstimate = Math.floor(Math.random() * 5) + 2; // 2-6 months
  const monthWord = monthWordMap[monthEstimate] || String(monthEstimate);
  const secondSentence = `Expect this energy to evolve across the next ${monthWord} months; steady effort keeps the momentum growing through that window.`;
  return `${leadSentence} ${secondSentence}`;
}

const router = express.Router();

router.use(async (_req, _res, next) => {
  try {
    await ensureTarotDeckSeeded();
    next();
  } catch (error) {
    next(error);
  }
});

router.get("/draw", async (req, res, next) => {
  try {
    const spread = req.query.spread === "full" ? "full" : "quick";
    const cardCount = spread === "full" ? 10 : 1;

    if (spread === "full") {
      const sessionToken = req.query.sessionId || req.get("x-tarot-session");
      if (!sessionToken) {
        return res
          .status(402)
          .json({ message: "Full 10-card spread is a premium feature. Supply a paid session token to continue." });
      }

      const session = await TarotSession.findOne({ _id: sessionToken, spreadType: "full" }).lean();
      if (!session || session.paymentStatus !== "paid") {
        return res
          .status(403)
          .json({ message: "This session is not authorized for a full spread yet. Complete payment and retry." });
      }
    }

    const matchStage = spread === "quick" ? { premiumOnly: false } : {};
    const pipeline = [];
    if (Object.keys(matchStage).length > 0) {
      pipeline.push({ $match: matchStage });
    }
    pipeline.push({ $sample: { size: cardCount } });

    const drawnCards = await TarotCard.aggregate(pipeline);
    if (drawnCards.length < cardCount) {
      return res.status(503).json({ message: "Not enough tarot cards are configured to serve this spread yet." });
    }

    const cards = [];
    // Resolve cards sequentially to avoid hammering translation/image providers when drawing full spreads.
    for (const card of drawnCards) {
      const reversed = Math.random() < 0.45;
      const baseInterpretation = reversed ? card.reversed : card.upright;
      const interpretation = buildGuidedInterpretation(baseInterpretation);
      const imageUrl = await ensureCardImageUrl(card);
      const translations = await getInterpretationTranslations(interpretation);
      cards.push({
        id: card._id.toString(),
        slug: card.slug,
        name: card.name,
        arcana: card.arcana,
        posture: reversed ? "reversed" : "upright",
        interpretation,
        originalInterpretation: baseInterpretation,
        keywords: card.keywords,
        imageUrl: imageUrl || null,
        premiumOnly: card.premiumOnly,
        interpretationTranslations: translations,
      });
    }

    return res.json({ spread, cards });
  } catch (error) {
    return next(error);
  }
});

router.post("/session", async (req, res, next) => {
  try {
    const { spreadType = "full", email, orderId, paymentStatus = "pending", metadata } = req.body || {};

    if (spreadType !== "full") {
      return res.status(400).json({ message: "Only full spreads require session records." });
    }

    const session = await TarotSession.create({
      spreadType,
      email,
      orderId,
      paymentStatus,
      metadata,
    });

    return res.status(201).json({ sessionId: session.id, status: session.paymentStatus });
  } catch (error) {
    return next(error);
  }
});

export default router;
