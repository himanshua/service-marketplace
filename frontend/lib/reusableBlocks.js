import { normalizePublicMediaUrl } from "./repeatableItemImage.js"

export function getMediaUrl(value) {
  const raw = typeof value === "object" ? value?.url : ""
  return normalizePublicMediaUrl(raw)
}

export function getPublicMediaApiUrl() {
  return "/api/website-content"
}

export function safeBlockHref(value) {
  const href = String(value || "")
  return /^(?:#|\/(?!\/)|https?:\/\/|mailto:|tel:)/i.test(href) ? href : ""
}
