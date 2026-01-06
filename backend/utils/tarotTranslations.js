import { translateText } from "./translate.js";

const interpretationCache = new Map();

export async function getInterpretationTranslations(interpretationText) {
  const baseText = (interpretationText || "").trim();
  if (!baseText) {
    return { es: null, hi: null };
  }
  if (interpretationCache.has(baseText)) {
    return interpretationCache.get(baseText);
  }

  const spanish = await translateText(baseText, "es");
  // Stagger Hindi request to keep provider load low when doing full spreads.
  const hindi = await translateText(baseText, "hi");

  const result = { es: spanish, hi: hindi };
  interpretationCache.set(baseText, result);
  return result;
}
