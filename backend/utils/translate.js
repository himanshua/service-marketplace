const translationCache = new Map();

const DEFAULT_TRANSLATE_URL = process.env.LIBRE_TRANSLATE_URL || "https://libretranslate.de";
const TRANSLATE_ENDPOINT = `${DEFAULT_TRANSLATE_URL.replace(/\/$/, "")}/translate`;

async function requestTranslation(text, targetLanguage, sourceLanguage = "en") {
  const payload = {
    q: text,
    source: sourceLanguage,
    target: targetLanguage,
    format: "text",
  };

  const response = await fetch(TRANSLATE_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "ServiceMarketplaceTarot/1.0 (translation@service-marketplace.local)",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Translation request failed with status ${response.status}`);
  }

  const data = await response.json();
  const translated = data?.translatedText;
  if (!translated || typeof translated !== "string") {
    throw new Error("Translation response missing text");
  }
  return translated.trim();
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
