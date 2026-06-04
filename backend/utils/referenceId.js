import crypto from "crypto";

function toAlphaNumUpper(value) {
  return String(value || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) return "XX";

  const initials = parts
    .slice(0, 2)
    .map((part) => toAlphaNumUpper(part).charAt(0))
    .join("");

  return (initials || "XX").padEnd(2, "X").slice(0, 2);
}

function getDateStamp(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

export function generateReferenceId({ prefix = "AT", name = "" } = {}) {
  const safePrefix = toAlphaNumUpper(prefix || "AT").slice(0, 4) || "AT";
  const initials = getInitials(name);
  const randomChunk = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${safePrefix}-${getDateStamp()}-${initials}${randomChunk}`;
}

export function normalizeIncomingReference(raw, { prefix = "AT" } = {}) {
  const safePrefix = toAlphaNumUpper(prefix || "AT").slice(0, 4) || "AT";
  const value = String(raw || "").trim().toUpperCase();
  if (!value) return "";
  if (!/^[A-Z0-9-]{8,64}$/.test(value)) return "";

  // Accept explicitly prefixed references and generic AT-* references from older flows.
  if (value.startsWith(`${safePrefix}-`) || value.startsWith("AT-")) {
    return value;
  }

  return "";
}
