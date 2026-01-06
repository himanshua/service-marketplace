import { translateText } from "./translate.js";

const interpretationCache = new Map();

function splitIntoClauses(text) {
  if (!text) return [];
  const clauses = text
    .split(/(?<=[.!?;])\s+/u)
    .map((segment) => segment.trim())
    .filter(Boolean);
  return clauses.length > 0 ? clauses : [text];
}

async function translateWithFallback(text, targetLanguage) {
  const direct = await translateText(text, targetLanguage);
  if (direct) return direct;
  const clauses = splitIntoClauses(text);
  if (clauses.length <= 1) {
    return null;
  }
  const translatedClauses = [];
  for (const clause of clauses) {
    const translatedClause = await translateText(clause, targetLanguage);
    if (!translatedClause) {
      return null;
    }
    translatedClauses.push(translatedClause);
  }
  return translatedClauses.join(" ");
}

export async function getInterpretationTranslations(interpretationText) {
  const baseText = (interpretationText || "").trim();
  if (!baseText) {
    return { es: null, hi: null };
  }
  const cached = interpretationCache.get(baseText);
  const result = { es: cached?.es || null, hi: cached?.hi || null };

  if (!result.es) {
    result.es = await translateWithFallback(baseText, "es");
  }

  if (!result.hi) {
    // Stagger Hindi request to keep provider load low when doing full spreads.
    result.hi = await translateWithFallback(baseText, "hi");
  }

  interpretationCache.set(baseText, result);
  return result;
}
