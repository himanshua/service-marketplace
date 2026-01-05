import TarotCard from "../models/TarotCard.js";

const tarotDeckSeed = [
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
