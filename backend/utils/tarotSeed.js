import TarotCard from "../models/TarotCard.js";

const majorArcanaSeed = [
  {
    slug: "fool",
    name: "The Fool",
    arcana: "major",
    keywords: ["new journey", "optimism", "trust"],
    upright: "Step forward with curiosity; the path opens as you move.",
    reversed: "Ground yourself before leaping so the dream can hold steady.",
    premiumOnly: false,
  },
  {
    slug: "magician",
    name: "The Magician",
    arcana: "major",
    keywords: ["focus", "manifestation", "skill"],
    upright: "Your tools are ready; channel intention into tangible action.",
    reversed: "Scatter leaves energy thin—re-center before continuing.",
    premiumOnly: false,
  },
  {
    slug: "high-priestess",
    name: "The High Priestess",
    arcana: "major",
    keywords: ["intuition", "mystery", "inner voice"],
    upright: "Let quiet wisdom surface; answers arrive between breaths.",
    reversed: "Listen for the whisper beneath the noise before you decide.",
    premiumOnly: false,
  },
  {
    slug: "empress",
    name: "The Empress",
    arcana: "major",
    keywords: ["nurture", "creativity", "abundance"],
    upright: "Tend your ideas like a garden and they flourish.",
    reversed: "Refill your own cup before promising more harvests.",
    premiumOnly: false,
  },
  {
    slug: "emperor",
    name: "The Emperor",
    arcana: "major",
    keywords: ["structure", "leadership", "authority"],
    upright: "Anchor plans with clear systems so others can rely on you.",
    reversed: "Flexibility protects the realm; soften rigid lines.",
    premiumOnly: false,
  },
  {
    slug: "hierophant",
    name: "The Hierophant",
    arcana: "major",
    keywords: ["tradition", "teaching", "values"],
    upright: "Review the lessons that shaped you; choose what still fits.",
    reversed: "Rewrite the rulebook where it no longer honors your spirit.",
    premiumOnly: false,
  },
  {
    slug: "lovers",
    name: "The Lovers",
    arcana: "major",
    keywords: ["alignment", "choice", "connection"],
    upright: "Make the decision that keeps head and heart in concert.",
    reversed: "Reconnect to personal truth before merging paths.",
    premiumOnly: false,
  },
  {
    slug: "chariot",
    name: "The Chariot",
    arcana: "major",
    keywords: ["drive", "victory", "discipline"],
    upright: "Hold the reins firmly—focused momentum brings wins.",
    reversed: "Realign your compass; force without direction stalls progress.",
    premiumOnly: false,
  },
  {
    slug: "strength",
    name: "Strength",
    arcana: "major",
    keywords: ["courage", "compassion", "inner power"],
    upright: "Lead with steady kindness; presence calms the storm.",
    reversed: "Self-judgment drains strength—offer yourself grace first.",
    premiumOnly: false,
  },
  {
    slug: "hermit",
    name: "The Hermit",
    arcana: "major",
    keywords: ["solitude", "wisdom", "search"],
    upright: "Dim the outer noise; your inner lantern has insight.",
    reversed: "Isolation has limits—share what you have found.",
    premiumOnly: false,
  },
  {
    slug: "wheel-of-fortune",
    name: "Wheel of Fortune",
    arcana: "major",
    keywords: ["cycles", "timing", "destiny"],
    upright: "A turn arrives—adapt quickly and welcome evolution.",
    reversed: "Release resistance; control returns once acceptance lands.",
    premiumOnly: false,
  },
  {
    slug: "justice",
    name: "Justice",
    arcana: "major",
    keywords: ["truth", "equilibrium", "law"],
    upright: "Act with transparency; balance honors everyone involved.",
    reversed: "Clarify the facts before calling a verdict.",
    premiumOnly: false,
  },
  {
    slug: "hanged-man",
    name: "The Hanged Man",
    arcana: "major",
    keywords: ["pause", "perspective", "surrender"],
    upright: "Suspension offers a new viewpoint; let insight ripen.",
    reversed: "Avoid stalling out of fear—move when the message lands.",
    premiumOnly: true,
  },
  {
    slug: "death",
    name: "Death",
    arcana: "major",
    keywords: ["transformation", "ending", "rebirth"],
    upright: "Release what is complete so renewal can arrive.",
    reversed: "Gentle transitions need conscious closure—finish the goodbye.",
    premiumOnly: true,
  },
  {
    slug: "temperance",
    name: "Temperance",
    arcana: "major",
    keywords: ["alchemy", "patience", "integration"],
    upright: "Blend your resources slowly; harmony emerges in time.",
    reversed: "Step back from extremes and rebalance your mix.",
    premiumOnly: true,
  },
  {
    slug: "devil",
    name: "The Devil",
    arcana: "major",
    keywords: ["attachment", "shadow", "temptation"],
    upright: "Name the pattern and you loosen its hold.",
    reversed: "Your exit door is open; walk through with intention.",
    premiumOnly: true,
  },
  {
    slug: "tower",
    name: "The Tower",
    arcana: "major",
    keywords: ["upheaval", "revelation", "breakthrough"],
    upright: "Sudden change clears space for truer foundations.",
    reversed: "Proactive adjustments soften the jolt—act now.",
    premiumOnly: true,
  },
  {
    slug: "star",
    name: "The Star",
    arcana: "major",
    keywords: ["hope", "healing", "guidance"],
    upright: "Refill with light; faith in the future returns strength.",
    reversed: "Restore your glow by honoring small daily rituals.",
    premiumOnly: true,
  },
  {
    slug: "moon",
    name: "The Moon",
    arcana: "major",
    keywords: ["dreams", "uncertainty", "intuition"],
    upright: "Follow subtle cues and let imagination translate the dark.",
    reversed: "Clear the fog with facts—intuition pairs well with proof.",
    premiumOnly: true,
  },
  {
    slug: "sun",
    name: "The Sun",
    arcana: "major",
    keywords: ["joy", "clarity", "vitality"],
    upright: "Celebrate wins loudly; warmth inspires everyone nearby.",
    reversed: "Reconnect with play to reignite your spark.",
    premiumOnly: true,
  },
  {
    slug: "judgement",
    name: "Judgement",
    arcana: "major",
    keywords: ["awakening", "reckoning", "call"],
    upright: "Answer the call to evolve; your voice matters now.",
    reversed: "Silence the doubt that keeps you from stepping up.",
    premiumOnly: true,
  },
  {
    slug: "world",
    name: "The World",
    arcana: "major",
    keywords: ["completion", "wholeness", "integration"],
    upright: "Celebrate the full circle and prepare for the next adventure.",
    reversed: "Close lingering loops so the finale truly sticks.",
    premiumOnly: true,
  },
];

const suitBlueprints = {
  wands: {
    name: "Wands",
    slug: "wands",
    keywords: ["creativity", "momentum", "vision"],
    domain: "creative momentum",
    shadow: "scattered sparks",
    nurture: "Sketch practical guardrails so inspiration has structure.",
    ally: "Invite collaborators who respect your pace.",
    recalibrate: "Refine the strategy before firing off the next volley.",
    care: "Schedule downtime to refuel your fire.",
    victory: "Mark milestones with playful celebration.",
  },
  cups: {
    name: "Cups",
    slug: "cups",
    keywords: ["intuition", "emotion", "connection"],
    domain: "emotional flow",
    shadow: "muddled feelings",
    nurture: "Name what you need and ask for reciprocal care.",
    ally: "Share your heart with someone who listens deeply.",
    recalibrate: "Clarify boundaries and revisit honest dialogue.",
    care: "Rest your heart with gentle rituals.",
    victory: "Celebrate by savoring the relationships that hold you.",
  },
  swords: {
    name: "Swords",
    slug: "swords",
    keywords: ["clarity", "strategy", "truth"],
    domain: "mental clarity",
    shadow: "overthinking static",
    nurture: "Return to the facts and structure your plan.",
    ally: "Consult a sparring partner who challenges you cleanly.",
    recalibrate: "Edit the plan and cut the excess noise.",
    care: "Give your mind deliberate rest breaks.",
    victory: "Celebrate progress with a crisp debrief.",
  },
  pentacles: {
    name: "Pentacles",
    slug: "pentacles",
    keywords: ["stability", "resource", "growth"],
    domain: "material foundation",
    shadow: "stagnant routines",
    nurture: "Invest time in sustainable habits.",
    ally: "Invite grounded partners who share responsibility.",
    recalibrate: "Review budgets and processes before scaling.",
    care: "Protect your body and schedule with healthy pacing.",
    victory: "Celebrate by honoring the steady work accomplished.",
  },
};

const rankBlueprints = [
  {
    key: "ace",
    label: "Ace",
    keywords: ["beginning", "spark", "potential"],
    premiumOnly: false,
    upright: (suit) =>
      `A fresh spark ignites your ${suit.domain}; take the first bold step while enthusiasm runs hot.`,
    reversed: (suit) =>
      `${suit.shadow.charAt(0).toUpperCase()}${suit.shadow.slice(1)} cloud the start. ${suit.nurture}`,
  },
  {
    key: "two",
    label: "Two",
    keywords: ["balance", "choice", "partnership"],
    premiumOnly: false,
    upright: (suit) =>
      `Balance emerging plans with shared intention; ${suit.ally}`,
    reversed: (suit) =>
      `Misaligned expectations slow your ${suit.domain}. Reset agreements before committing.`,
  },
  {
    key: "three",
    label: "Three",
    keywords: ["expansion", "collaboration", "vision"],
    premiumOnly: false,
    upright: (suit) =>
      `Momentum grows as you scan the horizon of your ${suit.domain}. Map the next milestone now.`,
    reversed: (suit) =>
      `Without clear roles, ${suit.domain} stalls. ${suit.recalibrate}`,
  },
  {
    key: "four",
    label: "Four",
    keywords: ["stability", "pause", "integration"],
    premiumOnly: false,
    upright: (suit) =>
      `Pause to integrate wins within your ${suit.domain}; ${suit.victory}`,
    reversed: (suit) =>
      `Restlessness cracks your foundation. ${suit.care}`,
  },
  {
    key: "five",
    label: "Five",
    keywords: ["challenge", "friction", "learning"],
    premiumOnly: false,
    upright: (suit) =>
      `Tension tests your grip on ${suit.domain}; healthy debate sharpens the path forward.`,
    reversed: (suit) =>
      `Petty friction drains focus. ${suit.recalibrate}`,
  },
  {
    key: "six",
    label: "Six",
    keywords: ["support", "recognition", "progress"],
    premiumOnly: false,
    upright: (suit) =>
      `Recognition arrives—your ${suit.domain} inspires others. Accept the spotlight graciously.`,
    reversed: (suit) =>
      `Fear of visibility dims momentum. ${suit.nurture}`,
  },
  {
    key: "seven",
    label: "Seven",
    keywords: ["defense", "integrity", "grit"],
    premiumOnly: false,
    upright: (suit) =>
      `Hold your stance; defend the evolution of your ${suit.domain} from dilution.`,
    reversed: (suit) =>
      `Exhaustion seeps in. ${suit.care}`,
  },
  {
    key: "eight",
    label: "Eight",
    keywords: ["speed", "signal", "alignment"],
    premiumOnly: false,
    upright: (suit) =>
      `Signals fly fast—channel this rush into decisive ${suit.domain}.`,
    reversed: (suit) =>
      `Overload scatters the message. ${suit.recalibrate}`,
  },
  {
    key: "nine",
    label: "Nine",
    keywords: ["resilience", "protection", "threshold"],
    premiumOnly: false,
    upright: (suit) =>
      `You are close to breakthrough; guard your ${suit.domain} boundaries with care.`,
    reversed: (suit) =>
      `Hyper-vigilance blocks trust. ${suit.ally}`,
  },
  {
    key: "ten",
    label: "Ten",
    keywords: ["completion", "transition", "harvest"],
    premiumOnly: false,
    upright: (suit) =>
      `A cycle closes—steward the harvest of your ${suit.domain} and share it wisely.`,
    reversed: (suit) =>
      `Carrying it alone strains your momentum. ${suit.ally}`,
  },
  {
    key: "page",
    label: "Page",
    keywords: ["curiosity", "study", "message"],
    premiumOnly: false,
    upright: (suit) =>
      `Curious signals invite you to study fresh facets of ${suit.domain}.`,
    reversed: (suit) =>
      `Distraction derails the lesson. ${suit.nurture}`,
  },
  {
    key: "knight",
    label: "Knight",
    keywords: ["pursuit", "drive", "risk"],
    premiumOnly: true,
    upright: (suit) =>
      `Drive surges—commit fully to your ${suit.domain} quest with disciplined motion.`,
    reversed: (suit) =>
      `Impulsive moves scorch progress. ${suit.recalibrate}`,
  },
  {
    key: "queen",
    label: "Queen",
    keywords: ["mastery", "intuition", "stewardship"],
    premiumOnly: true,
    upright: (suit) =>
      `Lead with composed stewardship; your ${suit.domain} nurtures others into confidence.`,
    reversed: (suit) =>
      `Self-neglect dulls your field. ${suit.care}`,
  },
  {
    key: "king",
    label: "King",
    keywords: ["authority", "vision", "execution"],
    premiumOnly: true,
    upright: (suit) =>
      `You set the tone for this realm of ${suit.domain}; guide with clarity and conviction.`,
    reversed: (suit) =>
      `Control clutches too tightly. ${suit.ally}`,
  },
];

function buildMinorArcanaSeed() {
  return rankBlueprints.flatMap((rank) =>
    Object.values(suitBlueprints).map((suit) => {
      const keywords = Array.from(new Set([...rank.keywords, ...suit.keywords])).slice(0, 6);
      return {
        slug: `${rank.key}-of-${suit.slug}`,
        name: `${rank.label} of ${suit.name}`,
        arcana: "minor",
        keywords,
        upright: rank.upright(suit),
        reversed: rank.reversed(suit),
        premiumOnly: rank.premiumOnly ?? false,
      };
    })
  );
}

const minorArcanaSeed = buildMinorArcanaSeed();
const tarotDeckSeed = [...majorArcanaSeed, ...minorArcanaSeed];

let seedPromise;

async function seedTarotDeck() {
  const count = await TarotCard.estimatedDocumentCount();
  if (count > 0) {
    return { inserted: 0 };
  }
  const result = await TarotCard.insertMany(tarotDeckSeed);
  return { inserted: result.length };
}

export function ensureTarotDeckSeeded() {
  if (!seedPromise) {
    seedPromise = seedTarotDeck().catch((error) => {
      seedPromise = undefined;
      throw error;
    });
  }
  return seedPromise;
}
