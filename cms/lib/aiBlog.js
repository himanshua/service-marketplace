import { randomUUID } from 'node:crypto'
import { normalizeBlogSlug } from './blog.js'

const ACTIONS = new Set(['ideas', 'outline', 'draft'])
const SITE_LABELS = {
  aheadterra: 'AheadTerra main',
  astro: 'AheadTerra Astrology',
  travel: 'AheadTerra Travel',
  dev: 'AheadTerra Development',
  realty: 'AheadTerra Realty',
  tax: 'AheadTerra Tax',
  security: 'AheadTerra Security',
  print: 'AheadTerra Print Store',
}

function clean(value, maxLength) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, maxLength)
}

function arrayOfStrings(value, limit, maxLength) {
  if (!Array.isArray(value)) return []
  return value.map((entry) => clean(entry, maxLength)).filter(Boolean).slice(0, limit)
}

export function validateAiBlogInput(input) {
  const action = clean(input?.action, 20)
  const siteKey = clean(input?.siteKey, 30) || 'aheadterra'
  if (!ACTIONS.has(action)) throw Object.assign(new Error('Choose ideas, outline or draft generation.'), { code: 'invalid_action' })
  if (!SITE_LABELS[siteKey]) throw Object.assign(new Error('Choose an approved AheadTerra site.'), { code: 'invalid_site' })
  return {
    action,
    siteKey,
    topic: clean(input?.topic, 300),
    audience: clean(input?.audience, 180),
    tone: clean(input?.tone, 120),
    keywords: arrayOfStrings(input?.keywords, 12, 80),
    category: clean(input?.category, 80),
    length: ['short', 'standard', 'long'].includes(input?.length) ? input.length : 'standard',
  }
}

function systemPrompt() {
  return [
    'You are the AheadTerra editorial assistant. Produce original, practical, region-aware content without unsafe claims.',
    'Do not invent product pricing, guarantees, testimonials, regulations, statistics, citations, payment details or current facts.',
    'Never include raw HTML, scripts, CSS, Markdown HTML, secrets, credentials or executable content.',
    'Return one JSON object only, with no markdown fence or commentary.',
    'All SEO copy must be factual and must not use keyword stuffing.',
  ].join(' ')
}

function userPrompt(input) {
  const requested = input.action === 'ideas'
    ? 'Generate 8 useful topic ideas and 8 title options. Keep outline and draft empty.'
    : input.action === 'outline'
      ? 'Generate 6 title options, 6 topic ideas and one detailed outline with 6 to 10 sections. Keep draft empty.'
      : 'Generate 5 title options, 5 topic ideas, one outline and a complete editable article draft.'
  const minimumSections = input.length === 'short' ? 4 : input.length === 'long' ? 9 : 6
  return JSON.stringify({
    instruction: requested,
    site: SITE_LABELS[input.siteKey],
    topic: input.topic,
    audience: input.audience || 'general AheadTerra readers',
    tone: input.tone || 'clear, professional and practical',
    keywords: input.keywords,
    preferredCategory: input.category,
    length: input.length,
    minimumDraftSections: minimumSections,
    schema: {
      topicIdeas: ['string'],
      titleOptions: ['string'],
      outline: ['string'],
      draft: {
        title: 'string',
        excerpt: 'string',
        sections: [{
          heading: 'string',
          paragraphs: ['string'],
          bullets: ['string optional'],
          quote: 'string optional',
        }],
        categories: ['string'],
        tags: ['string'],
        seo: {
          metaTitle: 'string <= 100 characters',
          metaDescription: 'string <= 320 characters',
          keywords: 'comma-separated string',
          imageSuggestions: ['descriptive image prompt string'],
        },
      },
    },
  })
}

function parseJsonContent(value) {
  const text = String(value || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try {
    return JSON.parse(text)
  } catch {
    throw Object.assign(new Error('The AI provider returned invalid JSON.'), { code: 'invalid_provider_output' })
  }
}

function providerConfig(env = process.env) {
  const proxyUrl = String(env.AI_INTERNAL_PROXY_URL || '').trim()
  const proxySecret = String(env.AI_INTERNAL_PROXY_SECRET || '').trim()
  if (proxyUrl && proxySecret) {
    return {
      apiKey: proxySecret,
      apiUrl: proxyUrl,
      bypassSecret: String(env.AI_VERCEL_AUTOMATION_BYPASS_SECRET || '').trim(),
      isProxy: true,
      model: String(env.AI_BLOG_MODEL || 'gemini-2.5-flash').trim(),
    }
  }
  const geminiKey = String(env.GEMINI_API_KEY || '').trim()
  const apiKey = String(env.AI_BLOG_API_KEY || env.OPENAI_API_KEY || geminiKey).trim()
  const apiUrl = String(
    env.AI_BLOG_API_URL
    || (geminiKey ? 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' : 'https://api.openai.com/v1/chat/completions'),
  ).trim()
  const model = String(
    env.AI_BLOG_MODEL
    || (geminiKey && !env.OPENAI_API_KEY ? 'gemini-2.5-flash' : 'gpt-4o-mini'),
  ).trim()
  if (!apiKey) throw Object.assign(new Error('AI Blog Writer is not configured.'), { code: 'ai_not_configured' })
  return { apiKey, apiUrl, isProxy: false, model }
}

function normalizeSection(section) {
  const heading = clean(section?.heading, 140)
  const paragraphs = arrayOfStrings(section?.paragraphs, 8, 2200)
  const bullets = arrayOfStrings(section?.bullets, 12, 500)
  const quote = clean(section?.quote, 700)
  if (!heading || (!paragraphs.length && !bullets.length && !quote)) return null
  return { heading, paragraphs, bullets, quote }
}

export function normalizeAiBlogOutput(raw, input) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw Object.assign(new Error('The AI provider returned an unsupported response.'), { code: 'invalid_provider_output' })
  }
  const draftRaw = raw.draft && typeof raw.draft === 'object' ? raw.draft : {}
  const sections = Array.isArray(draftRaw.sections)
    ? draftRaw.sections.map(normalizeSection).filter(Boolean).slice(0, 14)
    : []
  const draft = input.action === 'draft'
    ? {
        title: clean(draftRaw.title, 180),
        excerpt: clean(draftRaw.excerpt, 320),
        sections,
        categories: arrayOfStrings(draftRaw.categories, 8, 60),
        tags: arrayOfStrings(draftRaw.tags, 20, 60),
        seo: {
          metaTitle: clean(draftRaw.seo?.metaTitle, 100),
          metaDescription: clean(draftRaw.seo?.metaDescription, 320),
          keywords: clean(draftRaw.seo?.keywords, 500),
          imageSuggestions: arrayOfStrings(draftRaw.seo?.imageSuggestions, 6, 180),
        },
      }
    : null
  if (draft && (!draft.title || !draft.excerpt || !draft.sections.length)) {
    throw Object.assign(new Error('The AI draft is incomplete.'), { code: 'invalid_provider_output' })
  }
  return {
    topicIdeas: arrayOfStrings(raw.topicIdeas, 8, 180),
    titleOptions: arrayOfStrings(raw.titleOptions, 8, 180),
    outline: arrayOfStrings(raw.outline, 14, 180),
    draft,
  }
}

export async function generateAiBlogContent(input, { fetchImpl = fetch, env = process.env } = {}) {
  const config = providerConfig(env)
  const response = await fetchImpl(config.apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(config.isProxy ? { 'x-aheadterra-ai-secret': config.apiKey } : { Authorization: `Bearer ${config.apiKey}` }),
      'User-Agent': 'AheadTerra-CMS/1.0',
      'X-AheadTerra-Internal': '1',
      ...(config.bypassSecret ? { 'x-vercel-protection-bypass': config.bypassSecret } : {}),
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.6,
      max_tokens: 5000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt() },
        { role: 'user', content: userPrompt(input) },
      ],
    }),
  }).catch((error) => {
    throw Object.assign(new Error('AI provider is unavailable.'), { code: 'ai_unavailable', cause: error })
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const reason = response.status === 429 ? 'ai_rate_limited' : 'ai_provider_failed'
    throw Object.assign(new Error('AI generation failed.'), { code: reason, status: response.status })
  }
  const content = payload?.choices?.[0]?.message?.content
  const output = normalizeAiBlogOutput(parseJsonContent(content), input)
  return {
    id: randomUUID(),
    model: clean(payload?.model, 120) || config.model,
    output,
    usage: {
      inputTokens: Number(payload?.usage?.prompt_tokens || 0),
      outputTokens: Number(payload?.usage?.completion_tokens || 0),
      totalTokens: Number(payload?.usage?.total_tokens || 0),
    },
  }
}

export function aiDraftToPost(generated, { siteKey, featuredImage, authorName, authorBio, authorAvatar }) {
  const draft = generated?.draft
  if (!draft) throw Object.assign(new Error('Generate an article draft before saving.'), { code: 'invalid_draft' })
  const title = clean(draft.title, 180)
  const slug = normalizeBlogSlug(title)
  if (!title || !slug) throw Object.assign(new Error('The generated title is invalid.'), { code: 'invalid_draft' })
  if (!featuredImage) throw Object.assign(new Error('Select an approved featured image before saving the draft.'), { code: 'featured_image_required' })

  const children = []
  for (const section of draft.sections || []) {
    if (section.heading) children.push({ type: 'heading', tag: 'h2', children: [{ type: 'text', text: section.heading }] })
    for (const paragraph of section.paragraphs || []) {
      children.push({ type: 'paragraph', children: [{ type: 'text', text: paragraph }] })
    }
    if (section.bullets?.length) {
      children.push({
        type: 'list',
        listType: 'bullet',
        tag: 'ul',
        start: 1,
        children: section.bullets.map((text, index) => ({
          type: 'listitem',
          value: index + 1,
          children: [{ type: 'text', text }],
        })),
      })
    }
    if (section.quote) children.push({ type: 'quote', children: [{ type: 'text', text: section.quote }] })
  }

  return {
    siteKey,
    title,
    slug,
    excerpt: clean(draft.excerpt, 320),
    featuredImage,
    content: { root: { type: 'root', children } },
    author: {
      displayName: clean(authorName, 120) || 'AheadTerra',
      bio: clean(authorBio, 500),
      avatar: authorAvatar || null,
    },
    categories: (draft.categories || []).map((name) => ({ name, slug: normalizeBlogSlug(name) })).slice(0, 8),
    tags: (draft.tags || []).map((name) => ({ name })).slice(0, 20),
    status: 'draft',
    scheduledAt: null,
    publishedAt: null,
    seo: {
      metaTitle: clean(draft.seo?.metaTitle, 100),
      metaDescription: clean(draft.seo?.metaDescription, 320),
      keywords: clean(draft.seo?.keywords, 500),
    },
    aiMetadata: {
      generatedByAI: true,
      generationId: generated.generationId || '',
      model: generated.model || '',
      requiresReview: true,
      reviewApproved: false,
      reviewedAt: null,
      reviewedById: null,
      reviewedByEmail: null,
    },
  }
}

export async function saveAiPrivateDraft(payload, user, requestBody, generated) {
  const post = aiDraftToPost(generated, requestBody)
  return payload.create({
    collection: 'posts',
    data: post,
    overrideAccess: true,
    user,
  })
}
