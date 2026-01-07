import fetch from "node-fetch";

const translationCache = new Map();

const DEFAULT_TRANSLATE_URL = process.env.MYMEMORY_TRANSLATE_URL || "https://api.mymemory.translated.net/get";
const GOOGLE_TRANSLATE_URL = "https://translate.googleapis.com/translate_a/single";

async function requestMyMemoryTranslation(text, targetLanguage, sourceLanguage = "en") {
  const url = new URL(DEFAULT_TRANSLATE_URL);
  url.searchParams.set("q", text);
  url.searchParams.set("langpair", `${sourceLanguage}|${targetLanguage}`);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/json",
      "User-Agent": "ServiceMarketplaceTarot/1.0 (translation@service-marketplace.local)",
    },
  });

  if (!response.ok) {
    throw new Error(`Translation request failed with status ${response.status}`);
  }

  const data = await response.json();
  const translated = data?.responseData?.translatedText;
  if (!translated || typeof translated !== "string") {
    throw new Error("Translation response missing text");
  }
  return translated.replace(/&apos;/gi, "'").replace(/&quot;/gi, '"').trim();
}

async function requestGoogleTranslation(text, targetLanguage, sourceLanguage = "en") {
  const url = new URL(GOOGLE_TRANSLATE_URL);
  url.searchParams.set("client", "gtx");
  url.searchParams.set("sl", sourceLanguage);
  url.searchParams.set("tl", targetLanguage);
  url.searchParams.set("dt", "t");
  url.searchParams.set("q", text);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/json",
      "User-Agent": "ServiceMarketplaceTarot/1.0 (translation@service-marketplace.local)",
      Referer: "https://aheadterra.com",
    },
  });

  if (!response.ok) {
    throw new Error(`Google translation failed with status ${response.status}`);
  }

  const payload = await response.json();
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) {
    throw new Error("Unexpected Google translation response shape");
  }
  const translatedSegments = payload[0]
    .map((segment) => (Array.isArray(segment) && typeof segment[0] === "string" ? segment[0] : ""))
    .filter(Boolean);
  const translatedText = translatedSegments.join("").trim();
  if (!translatedText) {
    throw new Error("Google translation response empty");
  }
  return translatedText;
}

export async function translateText(text, targetLanguage, sourceLanguage = "en") {
  const cleanText = (text || "").trim();
  if (!cleanText) return null;
  const cacheKey = `${sourceLanguage}:${targetLanguage}:${cleanText}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }
  try {
    const translated = await requestMyMemoryTranslation(cleanText, targetLanguage, sourceLanguage);
    translationCache.set(cacheKey, translated);
    return translated;
  } catch (_error) {
    try {
      const fallback = await requestGoogleTranslation(cleanText, targetLanguage, sourceLanguage);
      translationCache.set(cacheKey, fallback);
      return fallback;
    } catch (__error) {
      return null;
    }
  }
}
