import { paperTypes, sizes } from "../app/print/printData.js"

function validPrice(value) {
  return Number.isFinite(value) && value >= 0
}

function validOptions(value, numericFields) {
  if (!Array.isArray(value) || !value.length) return null
  const ids = new Set()
  for (const option of value) {
    if (!option || typeof option.id !== "string" || !option.id || typeof option.label !== "string" || !option.label.trim()) return null
    if (ids.has(option.id) || numericFields.some((field) => !validPrice(option[field]))) return null
    ids.add(option.id)
  }
  return value
}

export function resolvePrintProductPricing(config = {}) {
  const sizesOverride = validOptions(config.sizes, ["noFrame", "frame"])
  const paperTypesOverride = validOptions(config.paperTypes, ["add"])
  return {
    sizes: sizesOverride || sizes,
    paperTypes: paperTypesOverride || paperTypes,
    digitalDownloadUsd: validPrice(config.digitalDownloadUsd) ? config.digitalDownloadUsd : 5,
    minimumPrintUsd: validPrice(config.minimumPrintUsd) ? config.minimumPrintUsd : 6,
    usdToInrRate: Number.isFinite(config.usdToInrRate) && config.usdToInrRate > 0 ? config.usdToInrRate : 95,
  }
}
