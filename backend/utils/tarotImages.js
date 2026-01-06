import fetch from "node-fetch";
import TarotCard from "../models/TarotCard.js";

const majorArcanaFileMeta = {
  fool: { index: 0, label: "Fool" },
  magician: { index: 1, label: "Magician" },
  "high-priestess": { index: 2, label: "High_Priestess" },
  empress: { index: 3, label: "Empress" },
  emperor: { index: 4, label: "Emperor" },
  hierophant: { index: 5, label: "Hierophant" },
  lovers: { index: 6, label: "Lovers" },
  chariot: { index: 7, label: "Chariot" },
  strength: { index: 8, label: "Strength" },
  hermit: { index: 9, label: "Hermit" },
  "wheel-of-fortune": { index: 10, label: "Wheel_of_Fortune" },
  justice: { index: 11, label: "Justice" },
  "hanged-man": { index: 12, label: "Hanged_Man" },
  death: { index: 13, label: "Death" },
  temperance: { index: 14, label: "Temperance" },
  devil: { index: 15, label: "Devil" },
  tower: { index: 16, label: "Tower" },
  star: { index: 17, label: "Star" },
  moon: { index: 18, label: "Moon" },
  sun: { index: 19, label: "Sun" },
  judgement: { index: 20, label: "Judgement" },
  world: { index: 21, label: "The_World" },
};

const suitOrder = ["wands", "cups", "swords", "pentacles"];

const rankOrder = [
  "ace",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "page",
  "knight",
  "queen",
  "king",
];

const rankLabel = {
  ace: "Ace",
  two: "Two",
  three: "Three",
  four: "Four",
  five: "Five",
  six: "Six",
  seven: "Seven",
  eight: "Eight",
  nine: "Nine",
  ten: "Ten",
  page: "Page",
  knight: "Knight",
  queen: "Queen",
  king: "King",
};

const fetchCache = new Map();

function getMinorArcanaMeta(card) {
  const [rankKey, , suitKey] = (card.slug || "").split("-");
  if (!rankKey || !suitKey) return null;
  const rankIndex = rankOrder.indexOf(rankKey);
  const suitIndex = suitOrder.indexOf(suitKey);
  if (rankIndex < 0 || suitIndex < 0) return null;
  const cardIndex = 22 + suitIndex * 14 + rankIndex;
  const label = `${rankLabel[rankKey]}_of_${suitKey.charAt(0).toUpperCase()}${suitKey.slice(1)}`;
  return { index: cardIndex, label };
}

function buildFileTitle(card) {
  if (!card) return null;
  if (card.arcana === "major") {
    const meta = majorArcanaFileMeta[card.slug];
    if (!meta) return null;
    const index = meta.index.toString().padStart(2, "0");
    return `RWS_Tarot_${index}_${meta.label}.jpg`;
  }
  const meta = getMinorArcanaMeta(card);
  if (!meta) return null;
  const index = meta.index.toString().padStart(2, "0");
  return `RWS_Tarot_${index}_${meta.label}.jpg`;
}

async function fetchImageUrlFromCommons(fileTitle) {
  if (!fileTitle) return null;
  if (fetchCache.has(fileTitle)) {
    return fetchCache.get(fileTitle);
  }
  const endpoint = new URL("https://en.wikipedia.org/w/api.php");
  endpoint.searchParams.set("action", "query");
  endpoint.searchParams.set("titles", `File:${fileTitle}`);
  endpoint.searchParams.set("prop", "imageinfo");
  endpoint.searchParams.set("iiprop", "url");
  endpoint.searchParams.set("format", "json");

  const response = await fetch(endpoint.toString(), {
    headers: {
      "User-Agent": "ServiceMarketplaceTarot/1.0 (tarot-bot@service-marketplace.local)",
    },
  });
  if (!response.ok) {
    return null;
  }
  const payload = await response.json();
  const pages = payload?.query?.pages || {};
  const firstPage = Object.values(pages)[0];
  const imageInfo = Array.isArray(firstPage?.imageinfo) ? firstPage.imageinfo[0] : null;
  const imageUrl = imageInfo?.url || null;
  if (imageUrl) {
    fetchCache.set(fileTitle, imageUrl);
  }
  return imageUrl;
}

export async function ensureCardImageUrl(card) {
  if (!card) return null;
  if (card.imageUrl) {
    return card.imageUrl;
  }
  const fileTitle = buildFileTitle(card);
  const imageUrl = await fetchImageUrlFromCommons(fileTitle);
  if (!imageUrl) {
    return null;
  }
  await TarotCard.updateOne({ _id: card._id }, { $set: { imageUrl } }).catch(() => {});
  return imageUrl;
}
