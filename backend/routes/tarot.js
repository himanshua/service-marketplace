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

const defaultActionPhrases = [
  "turn insight into decisive steps",
  "say yes to the aligned opportunity",
  "translate inner clarity into action",
];

const numerologyThemes = {
  1: { lens: "new beginnings", focus: ["ignite a fresh path", "launch the next chapter", "embrace a pioneer mindset"], contexts: ["career", "self", "projects"] },
  2: { lens: "partnership", focus: ["nurture vital connections", "open dialogue and listen closely", "support your closest allies"], contexts: ["love", "collaboration", "friendships"] },
  3: { lens: "expansion", focus: ["broadcast your ideas widely", "follow the easy wins", "let your voice travel"], contexts: ["visibility", "community", "creative work"] },
  4: { lens: "stability", focus: ["reinforce steady structures", "organize the moving pieces", "commit to sustainable pacing"], contexts: ["career", "home", "finances"] },
  5: { lens: "change", focus: ["experiment beyond the routine", "welcome the unexpected", "pivot toward the liveliest option"], contexts: ["projects", "adventure", "learning"] },
  6: { lens: "nurture", focus: ["restore warmth around you", "attend to your support system", "offer reassurance generously"], contexts: ["family", "love", "community"] },
  7: { lens: "insight", focus: ["study the hidden pattern", "give yourself reflective space", "document the lessons surfacing"], contexts: ["spiritual practice", "research", "personal growth"] },
  8: { lens: "power", focus: ["own your influence boldly", "invest in outcomes that scale", "negotiate from confidence"], contexts: ["career", "finances", "leadership"] },
  9: { lens: "completion", focus: ["honor what is concluding", "release what no longer serves", "celebrate the harvest"], contexts: ["projects", "relationships", "self"] },
};

const tarotThemeCatalog = {
  "love-relationships": {
    key: "love-relationships",
    label: "Love & Relationships",
    focusPhrases: ["show steady compassion", "nurture honest conversations", "share affection that feels unmistakable"],
    contextPhrases: ["your love story", "the partnership you treasure", "time with your heartmate"],
    actionPhrases: ["reignite shared romance", "plan a date night that feels overdue", "remind your partner how cherished they are"],
  },
  "marriage-family": {
    key: "marriage-family",
    label: "Marriage & Family",
    focusPhrases: ["create space for family rituals", "lead with patience at home", "offer grounded reassurance"],
    contextPhrases: ["your marriage vows", "the home you are building", "family tables and traditions"],
    actionPhrases: ["strengthen the bond holding your household", "renew the partnership that anchors your home", "share responsibilities with warmth at home"],
  },
  "career-work": {
    key: "career-work",
    label: "Career & Work",
    focusPhrases: ["step into visible leadership", "align projects with long-term goals", "build momentum with disciplined actions"],
    contextPhrases: ["your professional runway", "the team counting on you", "career milestones on the horizon"],
    actionPhrases: ["position yourself for the promotion you want", "guide your team toward its next milestone", "make your expertise impossible to overlook"],
  },
  "money-finance": {
    key: "money-finance",
    label: "Money & Finance",
    focusPhrases: ["audit spending with clear eyes", "focus on sustainable investments", "negotiate for balanced value"],
    contextPhrases: ["your financial safety net", "savings that steady the household", "the cashflow you manage"],
    actionPhrases: ["shore up the savings that keep you free", "structure the budget that funds your next leap", "secure cashflow so stress stops trailing you"],
  },
  "health-energy": {
    key: "health-energy",
    label: "Health & Energy",
    focusPhrases: ["honor consistent rhythms", "choose restorative movement", "anchor daily habits in nourishment"],
    contextPhrases: ["the body that carries you", "your daily vitality", "energy you want to protect"],
    actionPhrases: ["create rituals that recharge you daily", "say no to drains that sap your energy", "treat your body as the project at the top of the list"],
  },
  "education-learning": {
    key: "education-learning",
    label: "Education & Learning",
    focusPhrases: ["double down on your studies", "translate lessons into practice", "seek mentors who stretch you"],
    contextPhrases: ["your study plan", "the classroom moments ahead", "skills you are mastering"],
    actionPhrases: ["lock in the credential that opens doors", "let curiosity dictate tomorrow's reading list", "turn study hours into real-world progress"],
  },
  "children-fertility": {
    key: "children-fertility",
    label: "Children & Fertility",
    focusPhrases: ["create playful structure", "listen closely to emerging needs", "sustain gentle guidance"],
    contextPhrases: ["the children you cherish", "future family dreams", "nurseries and late-night check-ins"],
    actionPhrases: ["open gentle conversations with the kids", "plan the family rhythm you crave", "nurture the dream of growing your family"],
  },
  "travel-relocation": {
    key: "travel-relocation",
    label: "Travel & Relocation",
    focusPhrases: ["plan logistics with flexibility", "embrace discoveries on the move", "build support networks wherever you land"],
    contextPhrases: ["the journey you are mapping", "packing lists and departures", "new neighborhoods calling you"],
    actionPhrases: ["map the relocation that keeps calling", "book the scouting trip to see your next city", "design travel that refreshes your perspective"],
  },
  "spiritual-growth": {
    key: "spiritual-growth",
    label: "Spiritual Growth",
    focusPhrases: ["protect quiet reflection time", "follow intuitive nudges", "anchor rituals that center you"],
    contextPhrases: ["your sacred practices", "the inner sanctuary", "conversations with the divine"],
    actionPhrases: ["rebuild the ritual that steadies your soul", "journal the intuitive hits that keep arriving", "tend the altar of your inner life"],
  },
  "personal-growth-confidence": {
    key: "personal-growth-confidence",
    label: "Personal Growth & Confidence",
    focusPhrases: ["celebrate progress loudly", "invest in confidence-building reps", "voice your needs with clarity"],
    contextPhrases: ["your self-trust", "the inner coach cheering you", "moments where you stand tall"],
    actionPhrases: ["champion yourself in rooms that matter", "treat bold self-expression as a daily practice", "remind the world how powerfully you shine"],
  },
};

function calculateNumerologyFocus(date = new Date()) {
  const components = [
    date.getUTCDate(),
    date.getUTCMonth() + 1,
    date.getUTCFullYear(),
    date.getUTCHours(),
    date.getUTCMinutes(),
  ];
  const digits = components
    .map((value) => value.toString().split(""))
    .flat()
    .map((digit) => parseInt(digit, 10))
    .filter((digit) => Number.isFinite(digit));
  const digitSum = digits.reduce((sum, digit) => sum + digit, 0);
  const numerologyRoot = digitSum > 0 ? ((digitSum - 1) % 9) + 1 : 9;
  const theme = numerologyThemes[numerologyRoot] || numerologyThemes[1];
  return {
    number: numerologyRoot,
    digitSum,
    ...theme,
  };
}

function chooseRandom(array, fallback) {
  if (!Array.isArray(array) || array.length === 0) {
    return fallback;
  }
  const index = Math.floor(Math.random() * array.length);
  return array[index];
}

function buildGuidedInterpretation(baseText, date = new Date(), themeDescriptor) {
  const sanitized = sanitizeInterpretationBase(baseText);
  if (!sanitized) return "";
  const lowerFirst = lowercaseFirst(sanitized);
  const normalized = lowerFirst.startsWith("to ") ? lowerFirst.slice(3) : lowerFirst;
  const templateIndex = Math.floor(Math.random() * leadTemplates.length);
  const leadSentence = leadTemplates[templateIndex](normalized);
  const focus = calculateNumerologyFocus(date);
  const focusSource = Array.isArray(themeDescriptor?.focusPhrases) && themeDescriptor.focusPhrases.length > 0
    ? themeDescriptor.focusPhrases
    : focus.focus;
  const focusPhrase = chooseRandom(focusSource, "stay intentional");
  const contextSource = Array.isArray(themeDescriptor?.contextPhrases) && themeDescriptor.contextPhrases.length > 0
    ? themeDescriptor.contextPhrases
    : focus.contexts;
  const context = chooseRandom(contextSource, "your world");
  const actionSource = Array.isArray(themeDescriptor?.actionPhrases) && themeDescriptor.actionPhrases.length > 0
    ? themeDescriptor.actionPhrases
    : defaultActionPhrases;
  const actionPhrase = chooseRandom(actionSource, "welcome the shift arriving");
  const monthEstimate = Math.floor(Math.random() * 5) + 2; // 2-6 months
  const monthWord = monthWordMap[monthEstimate] || String(monthEstimate);
  const themeLead = themeDescriptor?.label
    ? `Over the next ${monthWord} months, expect that ${context} will transform;`
    : `Over the next ${monthWord} months, expect this energy to transform;`;
  const secondSentence = `${themeLead} stay ready to ${actionPhrase} while you ${focusPhrase}.`;
  return {
    text: `${leadSentence} ${secondSentence}`,
    meta: {
      number: focus.number,
      lens: focus.lens,
      focusPhrase,
      actionPhrase,
      context,
      monthEstimate,
      monthWord,
      timestamp: date.toISOString(),
      theme: themeDescriptor?.label || null,
      themeKey: themeDescriptor?.key || null,
    },
  };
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
    const themeKey = typeof req.query.theme === "string" ? req.query.theme : null;
    const themeDescriptor = spread === "quick" ? tarotThemeCatalog[themeKey] || null : null;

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
    const now = new Date();
    for (const card of drawnCards) {
      const reversed = Math.random() < 0.45;
      const baseInterpretation = reversed ? card.reversed : card.upright;
      const { text: interpretation, meta: numerologyMeta } = buildGuidedInterpretation(baseInterpretation, now, themeDescriptor);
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
        numerology: numerologyMeta,
        theme: themeDescriptor?.label || null,
        themeKey: themeDescriptor?.key || null,
      });
    }

    return res.json({ spread, cards, theme: themeDescriptor?.label || null, themeKey: themeDescriptor?.key || null });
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
