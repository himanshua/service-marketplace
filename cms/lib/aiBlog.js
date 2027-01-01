import { randomUUID } from 'node:crypto'
import { normalizeBlogSlug } from './blog.js'
import { aiDraftLexicalContent, normalizeAiBlogFormSlug } from './aiBlogForm.js'

const ACTIONS = new Set(['ideas', 'outline', 'draft'])
const PAGE_ACTIONS = new Set([
  'rewrite', 'improve', 'expand', 'shorten', 'heading', 'paragraph',
  'description', 'button_label', 'new_section', 'image', 'seo',
])
const LANGUAGES = new Set(['auto', 'en', 'hi'])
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

export function validateAiPageInput(input) {
  const operation = clean(input?.operation, 30)
  const siteKey = clean(input?.siteKey, 30)
  if (!PAGE_ACTIONS.has(operation)) throw Object.assign(new Error('Choose a supported page AI action.'), { code: 'invalid_page_action' })
  if (!SITE_LABELS[siteKey]) throw Object.assign(new Error('Choose an approved AheadTerra site.'), { code: 'invalid_site' })
  return {
    operation,
    siteKey,
    pageKey: clean(input?.pageKey, 120),
    sectionKey: clean(input?.sectionKey, 120),
    selectedText: clean(input?.selectedText, 5000),
    instruction: clean(input?.instruction, 1200),
    pageTitle: clean(input?.pageTitle, 300),
    sectionTitle: clean(input?.sectionTitle, 300),
    sectionText: clean(input?.sectionText, 12000),
    existingLabel: clean(input?.existingLabel, 300),
    language: LANGUAGES.has(input?.language) ? input.language : 'auto',
    pagePurpose: clean(input?.pagePurpose, 500),
    seoContext: clean(input?.seoContext, 1200),
    contentStructure: clean(input?.contentStructure, 1200),
  }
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
    language: ['en', 'hi'].includes(input?.language) ? input.language : 'en',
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
    'Avoid generic filler, repeated paragraphs, duplicate headings and recycled wording. Every section must add distinct practical value.',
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
    language: input.language === 'hi' ? 'Hindi' : 'English',
    length: input.length,
    minimumDraftSections: minimumSections,
    schema: {
      topicIdeas: ['string'],
      titleOptions: ['string'],
      outline: ['string'],
      draft: {
        language: 'en or hi, matching the requested language',
        title: 'string',
        excerpt: 'string',
        author: {
          displayName: 'string optional, a role or approved author label only',
          bio: 'string optional',
        },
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

function pageSystemPrompt() {
  return [
    systemPrompt(),
    'You are assisting with a live AheadTerra page. Return a proposal only; never claim to save or publish anything.',
    'Preserve existing images, URLs, payment destinations, WhatsApp links and business facts unless the requested field is explicitly a button label.',
    'Never generate scripts, HTML, CSS, unsafe URLs, prices, guarantees, testimonials or unsupported current facts.',
    'For a new section, return an approved reusable block shape. Use heroBlock for a focused introductory message or featuresBlock for a multi-point section.',
    'Do not repeat sentences or ideas already present in the context. Preserve brand terminology, page purpose, locked destinations and SEO intent.',
    'Match the requested language. If language is auto, infer it from the page context and continue in that language.',
  ].join(' ')
}

function pageUserPrompt(input) {
  const operationGuidance = {
    rewrite: 'Rewrite only the selected text. Keep its meaning and factual claims.',
    improve: 'Improve the selected text for grammar, clarity and professional tone without changing its meaning.',
    expand: 'Expand the selected text with useful detail while avoiding invented facts.',
    shorten: 'Shorten the selected text while preserving its useful meaning.',
    heading: 'Generate one concise heading for the current section. Return it in text.',
    paragraph: 'Generate one useful paragraph for the current section. Return it in text.',
    description: 'Generate one concise description for the current section. Return it in text.',
    button_label: 'Generate one concise action button label. Return it in text and never change a destination.',
    new_section: 'Generate one non-repetitive reusable section. Choose heroBlock or featuresBlock and provide 1-5 useful items when using featuresBlock.',
    image: 'Generate 3 safe descriptive image suggestions for the intended section. Do not generate, fetch or apply an image.',
    seo: 'Generate factual SEO title, description and comma-separated keywords for this exact page.',
  }[input.operation]
  return JSON.stringify({
    instruction: operationGuidance,
    adminInstruction: input.instruction,
    site: SITE_LABELS[input.siteKey],
    pageKey: input.pageKey,
    sectionKey: input.sectionKey,
    pageTitle: input.pageTitle,
    sectionTitle: input.sectionTitle,
    selectedText: input.selectedText,
    existingLabel: input.existingLabel,
    context: input.sectionText,
    pagePurpose: input.pagePurpose,
    seoContext: input.seoContext,
    existingContentStructure: input.contentStructure,
    language: input.language,
    schema: {
      text: 'string for text/label actions, otherwise empty',
      section: {
        blockType: 'heroBlock or featuresBlock',
        heading: 'string',
        subtitle: 'string',
        layout: 'split, centered, image-first, grid, columns, or stack',
        items: [{ title: 'string', description: 'string', imageSuggestion: 'string optional' }],
      },
      imageSuggestions: ['string descriptive image prompt'],
      seo: {
        metaTitle: 'string <= 100 characters',
        metaDescription: 'string <= 320 characters',
        keywords: 'comma-separated string',
        imageSuggestions: ['string optional'],
      },
    },
  })
}

function extractBalancedJsonObject(text) {
  const start = text.indexOf('{')
  if (start < 0) return ''
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i]
    if (inString) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }
    if (ch === '"') {
      inString = true
    } else if (ch === '{') {
      depth += 1
    } else if (ch === '}') {
      depth -= 1
      if (depth === 0) return text.slice(start, i + 1)
    }
  }
  return ''
}

function escapeControlCharsInJsonStrings(input) {
  let out = ''
  let inString = false
  let escaped = false
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]
    if (inString) {
      if (escaped) {
        out += ch
        escaped = false
        continue
      }
      if (ch === '\\') {
        out += ch
        escaped = true
        continue
      }
      if (ch === '"') {
        out += ch
        inString = false
        continue
      }
      const code = ch.charCodeAt(0)
      if (code === 0x0A) { out += '\\n'; continue }
      if (code === 0x0D) { out += '\\r'; continue }
      if (code === 0x09) { out += '\\t'; continue }
      if (code < 0x20) continue
      out += ch
      continue
    }
    if (ch === '"') inString = true
    out += ch
  }
  return out
}

function tryJsonParse(candidate) {
  if (!candidate) return { ok: false, value: null }
  try {
    return { ok: true, value: JSON.parse(candidate) }
  } catch {
    const repaired = escapeControlCharsInJsonStrings(candidate).replace(/,\s*([}\]])/g, '$1')
    if (repaired !== candidate) {
      try {
        return { ok: true, value: JSON.parse(repaired) }
      } catch {
        return { ok: false, value: null }
      }
    }
    return { ok: false, value: null }
  }
}

function parseJsonContent(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value
  }
  const rawText = Array.isArray(value)
    ? value.map((part) => (typeof part === 'string' ? part : String(part?.text || ''))).join('')
    : String(value || '')
  const trimmed = rawText.replace(/^[\uFEFF\u200B-\u200D]+/, '').trim()
  const unfenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()

  const candidates = [unfenced]
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fencedMatch?.[1]) candidates.push(fencedMatch[1].trim())
  const balanced = extractBalancedJsonObject(unfenced)
  if (balanced) candidates.push(balanced)

  for (const candidate of candidates) {
    const parsed = tryJsonParse(candidate)
    if (parsed.ok) return parsed.value
  }
  throw Object.assign(new Error('The AI provider returned invalid JSON.'), { code: 'invalid_provider_output' })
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

function normalizePageSection(section) {
  const heading = clean(section?.heading, 180)
  const subtitle = clean(section?.subtitle || (Array.isArray(section?.paragraphs) ? section.paragraphs.join(' ') : ''), 2400)
  const blockType = ['heroBlock', 'featuresBlock'].includes(section?.blockType) ? section.blockType : 'featuresBlock'
  const items = Array.isArray(section?.items)
    ? section.items.map((item) => ({
        title: clean(item?.title, 160),
        description: clean(item?.description, 1000),
        imageSuggestion: clean(item?.imageSuggestion, 180),
      })).filter((item) => item.title && item.description).slice(0, 5)
    : arrayOfStrings(section?.bullets, 5, 400).map((bullet) => ({ title: bullet, description: subtitle, imageSuggestion: '' }))
  if (!heading || (blockType === 'featuresBlock' && (!subtitle || !items.length)) || (blockType === 'heroBlock' && !subtitle)) return null
  const allowedLayouts = blockType === 'heroBlock' ? ['split', 'centered', 'image-first'] : ['grid', 'columns', 'stack']
  return {
    blockType,
    heading,
    subtitle,
    layout: allowedLayouts.includes(section?.layout) ? section.layout : allowedLayouts[0],
    items,
  }
}

function containsDevanagari(value) {
  return /[\u0900-\u097f]/.test(String(value || ''))
}

function countDevanagariChars(value) {
  const matches = String(value || '').match(/[\u0900-\u097f]/g)
  return matches ? matches.length : 0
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
      language: input.language,
        title: clean(draftRaw.title, 180),
        excerpt: clean(draftRaw.excerpt, 320),
      language: input.language,
      author: {
        displayName: clean(draftRaw.author?.displayName, 120),
        bio: clean(draftRaw.author?.bio, 500),
      },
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
  const draftLanguageText = draft
    ? [draft.title, draft.excerpt, ...draft.sections.flatMap((section) => [section.heading, ...section.paragraphs])].join(' ')
    : ''
  if (draft && (!draft.title || !draft.excerpt || !draft.sections.length
    || new Set(draft.sections.map((section) => section.heading.toLowerCase())).size !== draft.sections.length
    || (input.language === 'hi' && !containsDevanagari(draftLanguageText)))) {
    throw Object.assign(new Error('The AI draft is incomplete.'), { code: 'invalid_provider_output' })
  }
  return {
    topicIdeas: arrayOfStrings(raw.topicIdeas, 8, 180),
    titleOptions: arrayOfStrings(raw.titleOptions, 8, 180),
    outline: arrayOfStrings(raw.outline, 14, 180),
    draft,
  }
}

export function normalizeAiPageOutput(raw, input) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw Object.assign(new Error('The AI provider returned an unsupported response.'), { code: 'invalid_provider_output' })
  }
  const proposal = {
    operation: input.operation,
    text: clean(raw.text, 5000),
    section: input.operation === 'new_section' ? normalizePageSection(raw.section) : null,
    imageSuggestions: arrayOfStrings(raw.imageSuggestions, 6, 180),
    seo: input.operation === 'seo' ? {
      metaTitle: clean(raw.seo?.metaTitle, 100),
      metaDescription: clean(raw.seo?.metaDescription, 320),
      keywords: clean(raw.seo?.keywords, 500),
      imageSuggestions: arrayOfStrings(raw.seo?.imageSuggestions, 6, 180),
    } : { metaTitle: '', metaDescription: '', keywords: '', imageSuggestions: [] },
  }
  const hasText = !['new_section', 'image', 'seo'].includes(input.operation) && Boolean(proposal.text)
  if ((input.operation === 'new_section' && !proposal.section)
    || (input.operation === 'image' && !proposal.imageSuggestions.length)
    || (input.operation === 'seo' && !proposal.seo.metaTitle && !proposal.seo.metaDescription && !proposal.seo.keywords)
    || (!hasText && !['new_section', 'image', 'seo'].includes(input.operation))) {
    throw Object.assign(new Error('The AI page proposal is incomplete.'), { code: 'invalid_provider_output' })
  }
  return proposal
}

async function requestAiProvider({ messages, input, normalize, temperature = 0.6, maxTokens = 5000 }, {
  fetchImpl = fetch,
  env = process.env,
} = {}) {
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
      temperature,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' },
      messages,
    }),
  }).catch((error) => {
    throw Object.assign(new Error('AI provider is unavailable.'), { code: 'ai_unavailable', cause: error })
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const reason = response.status === 429 ? 'ai_rate_limited' : 'ai_provider_failed'
    throw Object.assign(new Error('AI generation failed.'), { code: reason, status: response.status })
  }
  const choice = payload?.choices?.[0]
  const rawContent = choice?.message?.content
  const isEmptyContent = rawContent == null
    || (typeof rawContent === 'string' && !rawContent.trim())
    || (Array.isArray(rawContent) && !rawContent.some((part) => String(typeof part === 'string' ? part : part?.text || '').trim()))
  if (isEmptyContent) {
    if (choice?.finish_reason === 'length') {
      throw Object.assign(
        new Error('The AI provider response was truncated before finishing JSON. Try a shorter duration or retry.'),
        { code: 'invalid_provider_output', status: 502 },
      )
    }
    const safeFinish = clean(choice?.finish_reason, 40)
    throw Object.assign(
      new Error(`The AI provider returned an empty response${safeFinish ? ` (finish_reason: ${safeFinish})` : ''}. Please retry.`),
      { code: 'invalid_provider_output', status: 502 },
    )
  }
  let parsedContent
  try {
    parsedContent = parseJsonContent(rawContent)
  } catch (error) {
    if (choice?.finish_reason === 'length') {
      throw Object.assign(
        new Error('The AI provider response was truncated before finishing JSON. Try a shorter duration or retry.'),
        { code: 'invalid_provider_output', status: 502 },
      )
    }
    throw error
  }
  return {
    id: randomUUID(),
    model: clean(payload?.model, 120) || config.model,
    output: normalize(parsedContent, input),
    usage: {
      inputTokens: Number(payload?.usage?.prompt_tokens || 0),
      outputTokens: Number(payload?.usage?.completion_tokens || 0),
      totalTokens: Number(payload?.usage?.total_tokens || 0),
    },
  }
}

export async function generateAiBlogContent(input, { fetchImpl = fetch, env = process.env } = {}) {
  return requestAiProvider({
    input,
    normalize: normalizeAiBlogOutput,
    messages: [
      { role: 'system', content: systemPrompt() },
      { role: 'user', content: userPrompt(input) },
    ],
  }, { fetchImpl, env })
}

export async function generateAiPageContent(input, { fetchImpl = fetch, env = process.env } = {}) {
  return requestAiProvider({
    input,
    normalize: normalizeAiPageOutput,
    temperature: 0.45,
    maxTokens: 2200,
    messages: [
      { role: 'system', content: pageSystemPrompt() },
      { role: 'user', content: pageUserPrompt(input) },
    ],
  }, { fetchImpl, env })
}

export async function generateAiVideoPlan(input, { fetchImpl = fetch, env = process.env } = {}) {
  const videoFormat = input.videoFormat === 'long' ? 'long' : 'short'
  const writerKind = input.writerKind === 'long' ? 'long' : input.writerKind === 'vlog' ? 'vlog' : 'short'
  const languageKind = input.languageKind === 'english' ? 'english' : 'hindi'
  const outputLanguage = languageKind === 'english' ? 'English' : 'Hindi'
  const durationSeconds = Math.max(
    videoFormat === 'long' ? 300 : 24,
    Math.min(videoFormat === 'long' ? 1200 : 180, Number(input.durationSeconds) || (videoFormat === 'long' ? 600 : 60)),
  )
  const targetWords = Math.round(durationSeconds * 2.05)
  return requestAiProvider({
    input: { ...input, videoFormat, durationSeconds },
    maxTokens: videoFormat === 'long' ? 12000 : 5000,
    normalize: (raw) => {
      const title = clean(raw?.title, 100)
      const description = clean(raw?.description, 4500)
      const scenes = Array.isArray(raw?.scenes)
        ? raw.scenes.map((scene) => ({
            heading: clean(scene?.heading, 180),
            narration: clean(scene?.narration, 5000),
            visualPrompt: clean(scene?.visualPrompt, 400),
          })).filter((scene) => scene.heading && scene.narration).slice(0, 40)
        : []
      const script = scenes.map((scene) => `${scene.heading}\n\n${scene.narration}`).join('\n\n')
      const words = script.split(/\s+/).filter(Boolean).length
      if (!title || !description || !scenes.length || words < targetWords * 0.6 || words > targetWords * 1.25) {
        throw Object.assign(new Error('The AI video script does not fit the requested duration without padding or clipping.'), { code: 'invalid_provider_output' })
      }
      return {
        title,
        description,
        tags: arrayOfStrings(raw?.tags, 30, 80),
        thumbnailPrompt: clean(raw?.thumbnailPrompt, 1000),
        script,
        scenes,
      }
    },
    messages: [
      {
        role: 'system',
        content: [
          systemPrompt(),
          'You are creating a Hindi voice-over video plan from an existing verified Blog article.',
          'Do not invent unsupported facts, prices, guarantees, testimonials or current claims.',
          'Do not pad or repeat content merely to reach duration. If the article cannot support the requested duration, use the useful details it actually supports and fail rather than adding filler.',
          'Every scene must add a distinct idea. Use natural spoken Hindi suitable for captions and narration.',
          'For Shorts, keep the narration concise and end with a clear short call to action.',
          writerKind === 'long'
            ? 'For this Long Writer request, create a genuinely long-form plan: a detailed opening hook and context, multiple clearly named sections, natural scene-to-scene transitions, scene-specific visual suggestions, a synthesis/conclusion, and a clear final takeaway. Each scene must contain substantive detailed narration rather than short list items.'
            : 'For this request, use the selected short/vlog format with a clear beginning, middle and conclusion.',
          'Return JSON only.',
        ].join(' '),
      },
      {
        role: 'user',
        content: JSON.stringify({
          article: input.article,
          videoFormat,
          durationSeconds,
          approximateWordTarget: targetWords,
          writerKind,
          language: outputLanguage,
          longFormRequirements: writerKind === 'long' ? {
            detailedIntroduction: true,
            structuredSections: true,
            naturalTransitions: true,
            sceneWiseVisualSuggestions: true,
            detailedNarration: true,
            conclusionAndTakeaway: true,
          } : null,
          schema: {
            title: videoFormat === 'short' ? 'YouTube Shorts title without invented facts' : 'long YouTube video title',
            description: 'Hindi description with article source preserved, max 4500 characters',
            tags: ['string'],
            thumbnailPrompt: 'safe descriptive thumbnail prompt',
            scenes: [{
              heading: 'section heading',
              narration: `natural detailed ${outputLanguage} narration, 300 words maximum per scene for practical processing`,
              visualPrompt: 'concise English visual prompt for AI scene image generation (no text, no watermark)',
            }],
          },
        }),
      },
    ],
  }, { fetchImpl, env })
}

export async function generateThreeParagraphShortRewrite(input, { fetchImpl = fetch, env = process.env } = {}) {
  const inputParagraphs = Array.isArray(input?.paragraphs) ? input.paragraphs : []
  if (inputParagraphs.length !== 3) {
    throw Object.assign(
      new Error(`Three-paragraph rewrite requires exactly 3 paragraphs (received ${inputParagraphs.length}).`),
      { code: 'short_three_segments_required', status: 400 },
    )
  }
  const SPEAKING_RATE_WPS = 2.05
  const durationSeconds = Number(input?.durationSeconds) || 60
  const perSceneSeconds = Number(input?.perSceneSeconds) || Math.round(durationSeconds / 3)
  const targetWordsPerScene = Math.max(8, Math.round(perSceneSeconds * SPEAKING_RATE_WPS))
  const totalTargetWords = targetWordsPerScene * 3
  const rawLanguageKind = String(input?.languageKind || 'hindi').trim().toLowerCase()
  const isHinglish = rawLanguageKind === 'hinglish' || rawLanguageKind === 'hi-latn'
  const isEnglish = rawLanguageKind === 'english' || rawLanguageKind === 'en-in'
  const outputLanguage = isEnglish
    ? 'English'
    : isHinglish
      ? 'Hinglish (hi-Latn) — natural conversational Roman-script Hindi-English'
      : 'Hindi'
  const tone = clean(input?.tone, 80) || 'Conversational'
  const targetAudience = clean(input?.targetAudience, 200)
  const callToAction = clean(input?.callToAction, 120)

  const minWords = Math.max(8, Math.floor(targetWordsPerScene * 0.8))
  const maxWords = Math.max(24, Math.ceil(targetWordsPerScene * 1.2))
  const minTotalSeconds = durationSeconds * 0.85
  const maxTotalSeconds = durationSeconds * 1.15

  const buildRequest = (retryNote = '') => ({
    input: { ...input, durationSeconds, perSceneSeconds, targetWordsPerScene, totalTargetWords },
    maxTokens: durationSeconds >= 120 ? 4000 : 2500,
    temperature: 0.55,
    normalize: (raw) => {
      if (raw?.insufficientSource === true) {
        const reason = clean(raw?.reason, 300)
          || `Source material is insufficient to safely expand to ${durationSeconds} seconds without inventing astrological facts.`
        throw Object.assign(new Error(reason), { code: 'insufficient_source_for_duration', status: 400 })
      }
      const rawParagraphs = Array.isArray(raw?.paragraphs) ? raw.paragraphs : []
      if (rawParagraphs.length !== 3) {
        throw Object.assign(
          new Error(`AI rewrite must return exactly 3 paragraphs (received ${rawParagraphs.length}).`),
          { code: 'invalid_provider_output', status: 502 },
        )
      }
      let totalWords = 0
      const paragraphs = inputParagraphs.map((orig, index) => {
        const candidate = rawParagraphs[index] || {}
        const rewrittenNarration = clean(
          String(candidate?.narration || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.;!?।])/g, '$1'),
          5000,
        )
        const wordCount = rewrittenNarration.split(/\s+/).filter(Boolean).length
        totalWords += wordCount
        if (!rewrittenNarration) {
          throw Object.assign(
            new Error(`AI rewrite returned an empty paragraph for Scene ${index + 1}.`),
            { code: 'invalid_provider_output', status: 502 },
          )
        }
        if (isHinglish && containsDevanagari(rewrittenNarration)) {
          const devCount = countDevanagariChars(rewrittenNarration)
          throw Object.assign(
            new Error(`Hinglish (hi-Latn) output must use Roman/Latin letters only, but ${devCount} Devanagari characters were detected in Scene ${index + 1}.`),
            { code: 'hinglish_devanagari_detected', status: 502 },
          )
        }
        if (wordCount < minWords) {
          throw Object.assign(
            new Error(
              `Source expansion for Scene ${index + 1} is too short (${wordCount} words; expected ${minWords}-${maxWords} words for a ${perSceneSeconds}s scene). Provide richer source details or choose a shorter duration.`,
            ),
            { code: 'insufficient_source_for_duration', status: 400 },
          )
        }
        if (wordCount > maxWords) {
          throw Object.assign(
            new Error(
              `AI expansion for Scene ${index + 1} has ${wordCount} words, exceeding the allowed range (${minWords}-${maxWords} words) for a ${perSceneSeconds}s scene.`,
            ),
            { code: 'invalid_provider_output', status: 502 },
          )
        }
        const visualPrompt = clean(
          String(candidate?.visualPrompt || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' '),
          400,
        )
        return {
          order: index + 1,
          heading: orig.heading,
          narration: rewrittenNarration,
          // Always preserve the exact extracted [BRACKET TEXT] without AI modification
          overlayText: String(orig.overlayText || ''),
          estimatedDuration: perSceneSeconds,
          visualPrompt,
          sceneMode: 'face-free',
          status: 'pending',
        }
      })
      const estimatedTotalSeconds = Math.round((totalWords / SPEAKING_RATE_WPS) * 10) / 10
      if (estimatedTotalSeconds < minTotalSeconds) {
        throw Object.assign(
          new Error(
            `Expanded narration (~${estimatedTotalSeconds}s, ${totalWords} words) is shorter than required for ${durationSeconds}s (minimum ~${Math.round(minTotalSeconds)}s). Provide more source details or choose a shorter duration.`,
          ),
          { code: 'insufficient_source_for_duration', status: 400 },
        )
      }
      if (estimatedTotalSeconds > maxTotalSeconds) {
        throw Object.assign(
          new Error(
            `Expanded narration (~${estimatedTotalSeconds}s, ${totalWords} words) exceeds the target ${durationSeconds}s window (maximum ~${Math.round(maxTotalSeconds)}s).`,
          ),
          { code: 'invalid_provider_output', status: 502 },
        )
      }
      const cleanTitle = clean(raw?.title, 180)
      const cleanDescription = clean(raw?.description, 4500)
      if (isHinglish && (containsDevanagari(cleanTitle) || containsDevanagari(cleanDescription))) {
        const devCount = countDevanagariChars(`${cleanTitle} ${cleanDescription}`)
        throw Object.assign(
          new Error(`Hinglish (hi-Latn) title and description must use Roman/Latin letters only, but ${devCount} Devanagari characters were detected.`),
          { code: 'hinglish_devanagari_detected', status: 502 },
        )
      }
      const script = paragraphs.map((p) => p.narration).join('\n\n')
      return {
        title: cleanTitle,
        description: cleanDescription,
        paragraphs,
        script,
        totalWords,
        estimatedTotalSeconds,
      }
    },
    messages: [
      {
        role: 'system',
        content: [
          systemPrompt(),
          isHinglish
            ? 'You are a senior Hinglish (hi-Latn) short-video script editor for AheadTerra. Write strictly in Roman/Latin letters only.'
            : 'You are a senior Hindi/English short-video script editor for AheadTerra.',
          'EXPAND (do NOT merely rewrite or shorten) the 3 provided rough source paragraphs into rich, natural, engaging, professional spoken narration that fills the selected video duration.',
          'Fix spelling, grammar, sentence flow, and Hinglish/Hindi-English phrasing.',
          'How to expand safely: use clear explanatory framing, smooth transitions between ideas, thoughtful listener reflection, and practical mindset context grounded strictly in the provided claims.',
          'STRICT FACTUAL PRESERVATION: Preserve every original astrological claim, planet, sign, date, timeframe, and meaning. NEVER invent new astrological predictions, planetary transits, dates, remedies, guarantees, or unsupported facts.',
          `Target approximately ${targetWordsPerScene} spoken words per scene (${perSceneSeconds}s per scene, ~${totalTargetWords} words total for ${durationSeconds}s at ${SPEAKING_RATE_WPS} words/sec). Each scene MUST be between ${minWords} and ${maxWords} words.`,
          'Return EXACTLY 3 expanded paragraphs in the exact original order (order 1, 2, 3).',
          ...(isHinglish ? [
            'CRITICAL LANGUAGE RULE (Hinglish hi-Latn): Write title, description, and ALL 3 narration paragraphs in natural conversational Hinglish using Roman script (Latin letters ONLY — even if the source input is written in Devanagari Hindi, transliterate/rewrite every single word into Roman letters).',
            'Example style: "Namaste, Singh Rashi ke saal 2027 ke is special horoscope mein aap sabhi ka swagat hai."',
            'NEVER output a single Devanagari character anywhere in title, description, or narration. ZERO Devanagari characters (U+0900–U+097F) allowed.',
            'Use natural everyday Indian Hindi-English mixing like real spoken speech. Do NOT produce formal/Sanskrit-heavy Hindi and do NOT translate formal Hindi word-for-word into English.',
            ...(retryNote ? [retryNote] : []),
          ] : []),
          'Never include square brackets [ ] or overlay text instructions inside the narration.',
          `If the source material genuinely cannot be safely expanded to ~${totalTargetWords} words without fabricating new astrological facts or repetitive filler, return JSON {"insufficientSource": true, "reason": "clear explanation"} instead of fabricating.`,
          'Return JSON only.',
        ].join(' '),
      },
      {
        role: 'user',
        content: JSON.stringify({
          language: outputLanguage,
          tone,
          ...(targetAudience ? { targetAudience } : {}),
          ...(callToAction && callToAction !== 'None' ? { callToAction } : {}),
          ...(isHinglish && retryNote ? { criticalCorrection: retryNote } : {}),
          totalDurationSeconds: durationSeconds,
          perSceneDurationSeconds: perSceneSeconds,
          targetWordsPerScene,
          totalTargetWords,
          minWordsPerScene: minWords,
          maxWordsPerScene: maxWords,
          speakingRateWordsPerSecond: SPEAKING_RATE_WPS,
          paragraphs: inputParagraphs.map((p, index) => ({
            order: index + 1,
            originalText: p.narration,
          })),
          schema: {
            title: isHinglish
              ? 'concise engaging Shorts title in Roman/Latin Hinglish ONLY (zero Devanagari)'
              : 'concise engaging Shorts title without invented facts',
            description: isHinglish
              ? 'brief accurate description in Roman/Latin Hinglish ONLY (zero Devanagari)'
              : 'brief accurate description preserving the original topic',
            paragraphs: [
              {
                order: 1,
                narration: isHinglish
                  ? `expanded natural conversational Hinglish (hi-Latn) in Roman/Latin letters ONLY — example: "Namaste, Singh Rashi ke saal 2027 ke is special horoscope mein aap sabhi ka swagat hai." — ZERO Devanagari characters (${minWords}-${maxWords} words, no brackets, no invented predictions)`
                  : `expanded natural ${outputLanguage} spoken narration (${minWords}-${maxWords} words, no brackets, no invented predictions)`,
                visualPrompt: 'concise English visual prompt for 9:16 scene image generation (no text, no watermark)',
              },
            ],
          },
        }),
      },
    ],
  })

  try {
    return await requestAiProvider(buildRequest(), { fetchImpl, env })
  } catch (error) {
    if (isHinglish && error?.code === 'hinglish_devanagari_detected') {
      return requestAiProvider(
        buildRequest('CRITICAL RETRY: Your previous output contained Devanagari script. Rewrite ALL 3 narration paragraphs using ONLY English/Roman/Latin letters (A-Z, a-z, numbers, basic punctuation). Zero Devanagari characters allowed.'),
        { fetchImpl, env },
      )
    }
    if (error?.code === 'invalid_provider_output' && /invalid JSON/i.test(String(error?.message || ''))) {
      return requestAiProvider(
        buildRequest('CRITICAL JSON RETRY: Return ONE strictly valid RFC 8259 JSON object only. No markdown fences, no commentary, no trailing commas, and escape any newlines inside string values as \\n.'),
        { fetchImpl, env },
      )
    }
    throw error
  }
}

export function aiDraftToPost(generated, { siteKey, featuredImage, authorName, authorBio, authorAvatar }) {
  const draft = generated?.draft
  if (!draft) throw Object.assign(new Error('Generate an article draft before saving.'), { code: 'invalid_draft' })
  const title = clean(draft.title, 180)
  const slug = normalizeAiBlogFormSlug(title)
  if (!title || !slug) throw Object.assign(new Error('The generated title is invalid.'), { code: 'invalid_draft' })
  if (!featuredImage) throw Object.assign(new Error('Select an approved featured image before saving the draft.'), { code: 'featured_image_required' })

  return {
    siteKey,
    language: draft.language === 'hi' ? 'hi' : 'en',
    title,
    slug,
    excerpt: clean(draft.excerpt, 320),
    featuredImage,
    content: aiDraftLexicalContent(draft),
    author: {
      displayName: clean(authorName, 120) || clean(draft.author?.displayName, 120) || 'AheadTerra',
      bio: clean(authorBio, 500) || clean(draft.author?.bio, 500),
      avatar: authorAvatar || null,
    },
    categories: (draft.categories || []).map((name, index) => ({ name, slug: normalizeAiBlogFormSlug(name) || `category-${index + 1}` })).slice(0, 8),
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

export const YOUTUBE_DESCRIPTION_MAX_CHARS = 5000
export const YOUTUBE_TAGS_MAX_TOTAL_CHARS = 500
export const BLOG_TAGS_MAX_ROWS = 20

export function normalizeYouTubeTags(rawTags, { maxCount = BLOG_TAGS_MAX_ROWS, maxTotalChars = YOUTUBE_TAGS_MAX_TOTAL_CHARS } = {}) {
  const list = Array.isArray(rawTags) ? rawTags : []
  const seen = new Set()
  const out = []
  let totalChars = 0
  for (const item of list) {
    const raw = typeof item === 'string' ? item : (item?.name || item?.tag || '')
    const tag = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 60)
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    // YouTube counts comma separators + quotes for multi-word tags conservatively
    const addedLen = tag.length + (out.length > 0 ? 1 : 0)
    if (totalChars + addedLen > maxTotalChars) break
    seen.add(key)
    out.push(tag)
    totalChars += addedLen
    if (out.length >= maxCount) break
  }
  return out
}

export function normalizeYouTubeDescription(rawDescription, { isShort = false, maxChars = YOUTUBE_DESCRIPTION_MAX_CHARS } = {}) {
  let desc = String(rawDescription || '').replace(/\r\n/g, '\n').trim()
  const hasShortsTag = /(^|\s)#shorts\b/i.test(desc)
  if (isShort && !hasShortsTag) {
    const suffix = desc ? '\n\n#Shorts' : '#Shorts'
    const allowedBody = Math.max(0, maxChars - suffix.length)
    desc = `${desc.slice(0, allowedBody).trimEnd()}${suffix}`
  }
  return desc.slice(0, maxChars)
}

export function extractPlainTextFromLexical(node) {
  if (!node) return ''
  if (typeof node === 'string') return node
  if (typeof node.text === 'string') return node.text
  if (Array.isArray(node.children)) {
    return node.children.map((child) => extractPlainTextFromLexical(child)).filter(Boolean).join(' ')
  }
  if (node.root) return extractPlainTextFromLexical(node.root)
  return ''
}

export async function generateUnifiedSeoMetadata(input, { fetchImpl = fetch, env = process.env } = {}) {
  const title = clean(input?.title, 180)
  const contentText = clean(
    typeof input?.content === 'string' ? input.content : extractPlainTextFromLexical(input?.content),
    8000,
  )
  if (!title && !contentText) {
    throw Object.assign(new Error('Blog Post title or content is required to generate SEO metadata.'), {
      code: 'seo_source_required',
      status: 400,
    })
  }
  const existingDescription = clean(input?.existingYoutubeDescription || input?.existingSeo?.metaDescription || input?.excerpt, 5000)
  const existingTags = normalizeYouTubeTags(input?.existingTags || [], { maxCount: BLOG_TAGS_MAX_ROWS })
  const includeShortsKeywords = input?.includeShortsKeywords !== false
  const language = String(input?.language || 'en').toLowerCase() === 'hi' ? 'Hindi' : 'English'

  return requestAiProvider({
    input: { title, language },
    maxTokens: 2000,
    temperature: 0.45,
    normalize: (raw) => {
      const tags = normalizeYouTubeTags(
        Array.isArray(raw?.tags) ? raw.tags : [],
        { maxCount: BLOG_TAGS_MAX_ROWS, maxTotalChars: YOUTUBE_TAGS_MAX_TOTAL_CHARS },
      )
      const youtubeDescription = normalizeYouTubeDescription(raw?.description || raw?.youtubeDescription || '', {
        isShort: false,
        maxChars: YOUTUBE_DESCRIPTION_MAX_CHARS,
      })
      if (!tags.length || !youtubeDescription) {
        throw Object.assign(new Error('The AI provider did not return usable SEO tags and description.'), {
          code: 'invalid_provider_output',
          status: 502,
        })
      }
      return { tags, youtubeDescription }
    },
    messages: [
      {
        role: 'system',
        content: [
          systemPrompt(),
          'You are an SEO and YouTube metadata specialist for AheadTerra.',
          'Generate ONE unified set of approved tags and ONE engaging YouTube/Shorts description strictly grounded in the provided Blog Post title and content.',
          'Tags rules: return up to 20 deduplicated high-intent tags (total <= 500 characters combined). Include topic keywords, zodiac/rashi names when present, common spelling variations (Hindi/Roman/English), and search terms. Include relevant Shorts keywords when appropriate.',
          'Description rules: meaningful, readable, SEO-friendly description under 5,000 characters. Preserve relevant existing links, hashtags, and useful existing SEO copy. Never spam duplicate or irrelevant keywords. Do not invent facts or promises.',
          'Return JSON only: { "tags": ["..."], "description": "..." }.',
        ].join(' '),
      },
      {
        role: 'user',
        content: JSON.stringify({
          title,
          language,
          includeShortsKeywords,
          ...(existingTags.length ? { existingTags } : {}),
          ...(existingDescription ? { existingDescription } : {}),
          content: contentText,
        }),
      },
    ],
  }, { fetchImpl, env })
}

export function hasAiSeoProviderConfig(env = process.env) {
  return Boolean(
    (String(env.AI_INTERNAL_PROXY_URL || '').trim() && String(env.AI_INTERNAL_PROXY_SECRET || '').trim())
    || String(env.AI_BLOG_API_KEY || env.OPENAI_API_KEY || env.GEMINI_API_KEY || '').trim(),
  )
}

/** @param {{ data?: any, originalDoc?: any, env?: any, fetchImpl?: any, generateFn?: any }} [opts] */
export async function ensurePostUnifiedSeoFields({
  data = null,
  originalDoc = null,
  env = process.env,
  fetchImpl = fetch,
  generateFn = generateUnifiedSeoMetadata,
} = {}) {
  if (!data || typeof data !== 'object') return { skipped: true, generatedFields: [] }
  const effectiveTags = Array.isArray(data.tags) ? data.tags : (originalDoc?.tags || [])
  const existingTags = normalizeYouTubeTags(effectiveTags, { maxCount: BLOG_TAGS_MAX_ROWS })
  const existingDescription = data.youtubeDescription !== undefined
    ? String(data.youtubeDescription || '').trim()
    : String(originalDoc?.youtubeDescription || '').trim()
  if (existingTags.length > 0 && existingDescription) {
    return { skipped: true, generatedFields: [] }
  }
  const title = clean(data.title ?? originalDoc?.title, 180)
  const content = data.content ?? originalDoc?.content
  if (!title && !extractPlainTextFromLexical(content)) {
    return { skipped: true, generatedFields: [] }
  }
  if (!hasAiSeoProviderConfig(env)) {
    return { skipped: true, generatedFields: [], reason: 'ai_not_configured' }
  }
  const generated = await generateFn({
    title,
    content,
    language: data.language ?? originalDoc?.language ?? 'en',
    excerpt: data.excerpt ?? originalDoc?.excerpt ?? '',
    existingSeo: data.seo ?? originalDoc?.seo,
    existingYoutubeDescription: existingDescription,
    existingTags,
    includeShortsKeywords: true,
  }, { fetchImpl, env })
  const generatedFields = []
  if (existingTags.length === 0 && generated?.output?.tags?.length) {
    data.tags = generated.output.tags.map((name) => ({ name }))
    generatedFields.push('tags')
  }
  if (!existingDescription && generated?.output?.youtubeDescription) {
    data.youtubeDescription = generated.output.youtubeDescription
    generatedFields.push('youtubeDescription')
  }
  return { skipped: false, generatedFields }
}

/** @param {{ title?: string, script?: string, postContent?: any, languageKind?: string, env?: any, fetchImpl?: any }} [opts] */
export async function generateOpeningHook({
  title = '',
  script = '',
  postContent = '',
  languageKind = 'hindi',
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const cleanTitle = clean(title, 180)
  const cleanScript = clean(script, 4000)
  const cleanPostContent = clean(
    typeof postContent === 'string' ? postContent : extractPlainTextFromLexical(postContent),
    4000,
  )
  if (!cleanTitle && !cleanScript && !cleanPostContent) {
    throw Object.assign(new Error('Video script or Blog Post content is required to generate an opening hook.'), {
      code: 'hook_source_required',
      status: 400,
    })
  }
  const rawLanguageKind = String(languageKind || 'hindi').trim().toLowerCase()
  const isHinglish = rawLanguageKind === 'hinglish' || rawLanguageKind === 'hi-latn'
  const isEnglish = rawLanguageKind === 'english' || rawLanguageKind === 'en-in'

  const buildRequest = (retryNote = '') => ({
    input: { title: cleanTitle },
    maxTokens: 800,
    temperature: 0.55,
    normalize: (raw) => {
      const narration = clean(raw?.narration, 280)
      const overlayText = clean(raw?.overlayText, 80)
      const visualPrompt = clean(raw?.visualPrompt, 500)
      if (!narration || !overlayText || !visualPrompt) {
        throw Object.assign(new Error('AI provider did not return a complete 3-second opening hook.'), {
          code: 'invalid_provider_output',
          status: 502,
        })
      }
      if (isHinglish && (containsDevanagari(narration) || containsDevanagari(overlayText))) {
        const devCount = countDevanagariChars(`${narration} ${overlayText}`)
        throw Object.assign(
          new Error(`Hinglish (hi-Latn) opening hook narration and overlayText must use Roman/Latin letters only, but ${devCount} Devanagari characters were detected.`),
          { code: 'hinglish_devanagari_detected', status: 502 },
        )
      }
      return { narration, overlayText, visualPrompt }
    },
    messages: [
      {
        role: 'system',
        content: [
          systemPrompt(),
          ...(isHinglish
            ? [
                'You create compelling, truthful 3-second Hinglish (hi-Latn) opening hooks for AheadTerra YouTube videos and Shorts.',
                'Write ONLY natural conversational Hinglish in Roman/Latin letters (A-Z, a-z, numbers, basic punctuation) speakable in ~3 seconds (5 to 12 words), strictly grounded in the provided title, script, and article content.',
                'ZERO Devanagari characters (U+0900–U+097F) allowed in narration or overlayText — even if source content contains Devanagari, transliterate into natural Roman Hinglish.',
                'Never invent predictions, clickbait guarantees, or facts not present in the source.',
                'Provide a short punchy Roman-script Hinglish on-screen overlayText (2 to 6 words, ZERO Devanagari) and a concise English photorealistic visualPrompt (no text, no letters, no watermark).',
                ...(retryNote ? [retryNote] : []),
              ]
            : isEnglish
              ? [
                  'You create compelling, truthful 3-second English opening hooks for AheadTerra YouTube videos and Shorts.',
                  'Write ONLY natural spoken English narration speakable in ~3 seconds (5 to 12 words), strictly grounded in the provided title, script, and article content.',
                  'Never invent predictions, clickbait guarantees, or facts not present in the source.',
                  'Provide a short punchy English on-screen overlayText (2 to 6 words) and a concise English photorealistic visualPrompt (no text, no letters, no watermark).',
                ]
              : [
                  'You create compelling, truthful 3-second Hindi opening hooks for AheadTerra YouTube videos and Shorts.',
                  'Write ONLY natural Hindi (Devanagari) narration speakable in ~3 seconds (5 to 12 words), strictly grounded in the provided title, script, and article content.',
                  'Never invent predictions, clickbait guarantees, or facts not present in the source.',
                  'Provide a short punchy Hindi on-screen overlayText (2 to 6 words) and a concise English photorealistic visualPrompt (no text, no letters, no watermark).',
                ]),
          'Return JSON only: { "narration": "...", "overlayText": "...", "visualPrompt": "..." }.',
        ].join(' '),
      },
      {
        role: 'user',
        content: JSON.stringify({
          title: cleanTitle,
          script: cleanScript,
          languageKind: isHinglish ? 'hi-Latn' : (isEnglish ? 'en-IN' : 'hindi'),
          ...(cleanPostContent ? { postContent: cleanPostContent } : {}),
          ...(isHinglish && retryNote ? { criticalCorrection: retryNote } : {}),
        }),
      },
    ],
  })

  try {
    return await requestAiProvider(buildRequest(), { fetchImpl, env })
  } catch (error) {
    if (isHinglish && error?.code === 'hinglish_devanagari_detected') {
      return requestAiProvider(
        buildRequest('CRITICAL RETRY: Your previous output contained Devanagari script. Rewrite BOTH narration and overlayText using ONLY Roman/Latin letters (A-Z, a-z, numbers, basic punctuation). Zero Devanagari characters allowed.'),
        { fetchImpl, env },
      )
    }
    throw error
  }
}
