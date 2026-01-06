import fetch from "node-fetch";

const translationCache = new Map();

const DEFAULT_TRANSLATE_URL = process.env.MYMEMORY_TRANSLATE_URL || "https://api.mymemory.translated.net/get";

async function requestTranslation(text, targetLanguage, sourceLanguage = "en") {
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

export async function translateText(text, targetLanguage, sourceLanguage = "en") {
  const cleanText = (text || "").trim();
  if (!cleanText) return null;
  const cacheKey = `${sourceLanguage}:${targetLanguage}:${cleanText}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }
  try {
    const translated = await requestTranslation(cleanText, targetLanguage, sourceLanguage);
    translationCache.set(cacheKey, translated);
    return translated;
  } catch (_error) {
    return null;
  }
}
