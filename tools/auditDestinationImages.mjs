import fs from "node:fs";
import path from "node:path";
import https from "node:https";

const root = process.cwd();
const dataFile = path.join(root, "frontend", "app", "destinations", "destinationData.js");
const publicDir = path.join(root, "frontend", "public");

function collectDestinations(source) {
  const entries = [];
  const regex = /\["([^"]+)",\s*"([^"]+)"/g;
  let match;
  while ((match = regex.exec(source))) {
    entries.push({ slug: match[1], name: match[2].replace(/\\"/g, '"') });
  }
  return entries.filter((item, index, array) => array.findIndex((candidate) => candidate.slug === item.slug) === index);
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { "User-Agent": "AheadTerra-Destination-Audit/1.0" } }, (response) => {
      if (response.statusCode !== 200) {
        response.resume();
        reject(new Error(`HTTP ${response.statusCode}`));
        return;
      }
      let body = "";
      response.on("data", (chunk) => { body += chunk; });
      response.on("end", () => {
        try { resolve(JSON.parse(body)); } catch (error) { reject(error); }
      });
    }).on("error", reject);
  });
}

async function findCommonsImage(name) {
  const normalizedName = name.replace(/\s*\/\s*/g, " ").replace(/&/g, "and");
  const search = encodeURIComponent(normalizedName);
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${search}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json`;
  const json = await fetchJson(url);
  const pages = json.query?.pages ? Object.values(json.query.pages) : [];
  const candidates = pages
    .map((page) => ({ title: page.title || "", image: page.imageinfo?.[0]?.thumburl || page.imageinfo?.[0]?.url }))
    .filter((item) => /\.(jpg|jpeg|webp)$/i.test(item.image || "") && Boolean(item.image));
  return candidates[0] || null;
}

async function download(url, destination) {
  await fs.promises.mkdir(path.dirname(destination), { recursive: true });
  return new Promise((resolve, reject) => {
    const request = https.get(url, { headers: { "User-Agent": "AheadTerra-Destination-Audit/1.0" } }, (response) => {
      if (response.statusCode !== 200) {
        response.resume();
        reject(new Error(`HTTP ${response.statusCode}`));
        return;
      }
      const file = fs.createWriteStream(destination);
      response.pipe(file);
      file.on("finish", () => file.close(() => resolve(destination)));
    });
    request.on("error", reject);
  });
}

const source = fs.readFileSync(dataFile, "utf8");
const destinations = collectDestinations(source);
const existingMap = new Map();
const mapBlock = source.match(/const EXACT_IMAGE_MAP = \{([\s\S]*?)\n\};/)?.[1] || "";
for (const line of mapBlock.split("\n")) {
  const match = line.match(/^\s*(?:"([^"]+)"|([a-z0-9-]+)):\s*"([^"]+)"/);
  if (match) existingMap.set(match[1] || match[2], match[3]);
}

const audit = [];
for (const item of destinations) {
  const mapped = existingMap.get(item.slug);
  if (mapped) {
    const absolute = path.join(publicDir, mapped.replace(/^\//, "").replaceAll("/", path.sep));
    audit.push({ ...item, image: mapped, exists: fs.existsSync(absolute), source: "existing map" });
    continue;
  }

  try {
    const found = await findCommonsImage(item.name);
    if (!found) {
      audit.push({ ...item, image: null, exists: false, source: "not found" });
      continue;
    }
    const filename = `${item.slug}.jpg`;
    const relative = `/images/wiki/destinations/${filename}`;
    const absolute = path.join(publicDir, "images", "wiki", "destinations", filename);
    await download(found.image, absolute);
    audit.push({ ...item, image: relative, exists: fs.existsSync(absolute), source: found.title });
  } catch (error) {
    audit.push({ ...item, image: null, exists: false, source: error.message });
  }

  await new Promise((resolve) => setTimeout(resolve, 140));
}

const reportPath = path.join(root, "tools", "destination-image-audit.json");
fs.writeFileSync(reportPath, JSON.stringify(audit, null, 2));

const verifiedEntries = audit.filter((item) => item.exists && item.image);
const mapLines = verifiedEntries.map((item) => {
  const key = /^[a-z0-9-]+$/.test(item.slug) ? item.slug : JSON.stringify(item.slug);
  return `  ${key}: ${JSON.stringify(item.image)},`;
});
let rewrittenSource = source;
if (/const EXACT_IMAGE_MAP = \{/.test(rewrittenSource)) {
  rewrittenSource = rewrittenSource.replace(/const EXACT_IMAGE_MAP = \{[\s\S]*?\n\};/, `const EXACT_IMAGE_MAP = {\n${mapLines.join("\n")}\n};`);
  fs.writeFileSync(dataFile, rewrittenSource);
}

console.log(JSON.stringify({ total: audit.length, working: verifiedEntries.length, missing: audit.length - verifiedEntries.length }, null, 2));
