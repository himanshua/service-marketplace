export const PERMANENT_CONTACT_CALL = '📞 Call: +91 9336254564'
export const PERMANENT_CONTACT_WHATSAPP = '💬 WhatsApp: https://wa.me/919336254564'
export const PERMANENT_CONTACT_WEBSITE = '🌐 Website: https://aheadterra.com'
export const PERMANENT_CONTACT_FOOTER = [
  PERMANENT_CONTACT_CALL,
  PERMANENT_CONTACT_WHATSAPP,
  PERMANENT_CONTACT_WEBSITE,
].join('\n')

function normalizeLegacyWhatsAppUrls(text) {
  return String(text || '').replace(/https?:\/\/wa\.me\/9336254564\b/gi, 'https://wa.me/919336254564')
    .replace(/\bwa\.me\/9336254564\b/gi, 'wa.me/919336254564')
}

function hasCallNumber(text) {
  const value = String(text || '')
  return /call:[^\n]*9336254564/i.test(value)
    || /\+91[\s-]*93362[\s-]*54564/.test(value)
}

function hasWhatsAppLink(text) {
  return /wa\.me\/919336254564\b/i.test(String(text || ''))
}

function hasExactWebsite(text) {
  return /(^|[\s(])https:\/\/aheadterra\.com(\/?($|[\s),]))/i.test(String(text || ''))
}

export function hasPermanentContactDetails(text) {
  const value = String(text || '')
  return hasCallNumber(value)
    && hasWhatsAppLink(value)
    && hasExactWebsite(value)
}

export function appendPermanentContactDetails(baseText, { maxChars = 5000, extraLines = [] } = {}) {
  const limit = Math.max(1, Number(maxChars) || 5000)
  const cleanBase = normalizeLegacyWhatsAppUrls(String(baseText || '').replace(/\r\n/g, '\n')).trim()
  const suffixParts = []

  for (const line of extraLines) {
    const clean = String(line || '').trim()
    if (clean && !cleanBase.includes(clean)) {
      suffixParts.push(clean)
    }
  }

  if (!hasPermanentContactDetails(cleanBase)) {
    const contactLines = []
    if (!hasCallNumber(cleanBase)) contactLines.push(PERMANENT_CONTACT_CALL)
    if (!hasWhatsAppLink(cleanBase)) contactLines.push(PERMANENT_CONTACT_WHATSAPP)
    if (!hasExactWebsite(cleanBase)) contactLines.push(PERMANENT_CONTACT_WEBSITE)
    if (contactLines.length) suffixParts.push(contactLines.join('\n'))
  }

  const suffix = suffixParts.join('\n\n')
  if (!suffix) return cleanBase.slice(0, limit)
  if (!cleanBase) return suffix.slice(0, limit)
  if (suffix.length >= limit) return suffix.slice(0, limit)
  const allowedBody = limit - suffix.length - 2
  if (allowedBody <= 0) return suffix.slice(0, limit)
  const trimmedBody = cleanBase.length > allowedBody
    ? `${cleanBase.slice(0, Math.max(0, allowedBody - 1)).trimEnd()}…`
    : cleanBase
  return `${trimmedBody}\n\n${suffix}`.slice(0, limit)
}
