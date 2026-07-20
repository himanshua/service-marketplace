import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI, Modality } from "@google/genai";

const rootDir = process.cwd();

function loadLocalEnv() {
  const envPath = path.join(rootDir, ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^['"]|['"]$/g, "");
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {};

  for (let index = 0; index < args.length; index += 1) {
    const item = args[index];
    if (!item.startsWith("--")) continue;

    const key = item.slice(2);
    const next = args[index + 1];
    if (!next || next.startsWith("--")) {
      parsed[key] = true;
    } else {
      parsed[key] = next;
      index += 1;
    }
  }

  return parsed;
}

function usage() {
  console.log(`Usage:
node tools/generate-one-print-image.mjs --output frontend/public/images/aries-red-rose.png --prompt "professional macro red rose photo"

Optional:
  --model gemini-3.1-flash-image
`);
}

loadLocalEnv();

const args = parseArgs();
const output = args.output;
const prompt = args.prompt;
const model = args.model || process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";

if (!output || !prompt) {
  usage();
  process.exit(1);
}

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing. Pull .env.local from Vercel or set it in your shell.");
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const response = await ai.models.generateContent({
  model,
  contents: prompt,
  config: {
    responseModalities: [Modality.TEXT, Modality.IMAGE],
  },
});

const parts = response?.candidates?.[0]?.content?.parts || [];
const imagePart = parts.find((part) => part.inlineData?.data);

if (!imagePart) {
  const text = parts.map((part) => part.text).filter(Boolean).join("\n");
  throw new Error(`Gemini did not return an image.${text ? ` Response text: ${text}` : ""}`);
}

const outputPath = path.resolve(rootDir, output);
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, Buffer.from(imagePart.inlineData.data, "base64"));

console.log(`Saved ${path.relative(rootDir, outputPath)}`);