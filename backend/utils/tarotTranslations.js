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

  const [spanish, hindi] = await Promise.all([
    translateText(baseText, "es"),
    translateText(baseText, "hi"),
  ]);

  const result = { es: spanish, hi: hindi };
  interpretationCache.set(baseText, result);
  return result;
}
