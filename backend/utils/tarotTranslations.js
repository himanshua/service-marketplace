import { translateText } from "./translate.js";

const interpretationCache = new Map();

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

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

async function attemptTranslation(text, targetLanguage, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const translated = await translateWithFallback(text, targetLanguage);
    if (translated) {
      return translated;
    }
    if (attempt < retries) {
      await sleep(250 * (attempt + 1));
    }
  }
  return null;
}

export async function getInterpretationTranslations(interpretationText) {
  const baseText = (interpretationText || "").trim();
  if (!baseText) {
    return { es: null, hi: null };
  }
  const cached = interpretationCache.get(baseText) || {};
  const nextResult = { es: cached.es || null, hi: cached.hi || null };

  if (!nextResult.es) {
    nextResult.es = await attemptTranslation(baseText, "es");
    if (nextResult.es) {
      cached.es = nextResult.es;
    }
  }

  if (!nextResult.hi) {
    // Stagger Hindi request to keep provider load low when doing full spreads.
    nextResult.hi = await attemptTranslation(baseText, "hi");
    if (nextResult.hi) {
      cached.hi = nextResult.hi;
    }
  }

  if (cached.es || cached.hi) {
    interpretationCache.set(baseText, { ...cached });
  }

  return nextResult;
}
