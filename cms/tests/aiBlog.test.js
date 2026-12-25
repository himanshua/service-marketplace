import test from 'node:test'
import assert from 'node:assert/strict'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { buildConfig, getPayload } from 'payload'
import { Posts } from '../collections/Posts.ts'
import { VideoAssets } from '../collections/VideoAssets.ts'
import { AiBlogRuns } from '../collections/AiBlogRuns.ts'
import { AiBlogAutomations } from '../collections/AiBlogAutomations.ts'
import { handleAiBlogRequest } from '../lib/aiBlogHttp.js'
import {
  aiDraftToPost,
  generateAiBlogContent,
  generateAiVideoPlan,
  generateAiPageContent,
  normalizeAiBlogOutput,
  normalizeAiPageOutput,
  validateAiBlogInput,
  validateAiPageInput,
} from '../lib/aiBlog.js'
import { mergeAiDraftIntoPostForm } from '../lib/aiBlogForm.js'
import { publishScheduledBlogPosts } from '../lib/blog.js'
import { runDueAiBlogAutomations } from '../lib/aiBlogAutomation.js'
import { canonicalizePageBlocks } from '../lib/pageBlocks.js'

const generatedDraft = {
  topicIdeas: ['Practical web content workflows'],
  titleOptions: ['A useful centralized blog workflow'],
  outline: ['Introduction', 'Workflow'],
  draft: {
    title: 'A useful centralized blog workflow',
    excerpt: 'A practical overview of a safe content workflow.',
    sections: [{
      heading: 'Plan the workflow',
      paragraphs: ['Review the subject and intended audience before generating a draft.'],
      bullets: ['Keep generated content private.', 'Require human approval.'],
      quote: 'Useful automation still needs responsible review.',
    }],
    categories: ['Technology'],
    tags: ['AI', 'CMS'],
    seo: {
      metaTitle: 'A useful centralized blog workflow',
      metaDescription: 'A practical overview of a safe AI-assisted content workflow.',
      keywords: 'AI blog, CMS workflow',
      imageSuggestions: ['Editorial workflow with a content review checklist'],
    },
  },
}

test('long video writer requests detailed English structure and preserves scene visual prompts', async () => {
  const paragraph = Array.from({ length: 75 }, (_, index) => `word${index}`).join(' ')
  const scenes = Array.from({ length: 6 }, (_, index) => ({
    heading: `Section ${index + 1}`,
    narration: paragraph,
    visualPrompt: `Educational scene visual ${index + 1}`,
  }))
  let requestBody
  const result = await generateAiVideoPlan({
    article: 'Verified source article',
    videoFormat: 'long',
    durationSeconds: 300,
    writerKind: 'long',
    languageKind: 'english',
  }, {
    env: {
      AI_BLOG_API_KEY: 'test-key',
      AI_BLOG_API_URL: 'https://ai.example.test/chat',
      AI_BLOG_MODEL: 'test-model',
    },
    fetchImpl: async (_url, options) => {
      requestBody = JSON.parse(options.body)
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({
                title: 'Detailed English long-form plan',
                description: 'A detailed English explanation.',
                tags: ['English', 'Astrology'],
                thumbnailPrompt: 'Long-form educational thumbnail',
                scenes,
              }),
            },
          }],
        }),
      }
    },
  })

  const messages = requestBody.messages.map((message) => message.content)
  assert.match(messages[0], /genuinely long-form plan/)
  assert.match(messages[1], /"writerKind":"long"/)
  assert.match(messages[1], /"language":"English"/)
  assert.match(messages[1], /"naturalTransitions":true/)
  assert.match(messages[1], /"sceneWiseVisualSuggestions":true/)
  assert.equal(result.output.scenes.length, 6)
  assert.ok(result.output.scenes.every((scene) => scene.visualPrompt))
})

test('AI blog input and provider output are bounded and validated', async () => {
  const input = validateAiBlogInput({
    action: 'draft',
    siteKey: 'aheadterra',
    topic: '  Centralized publishing  ',
    keywords: ['cms', ' '.repeat(4)],
  })
  assert.equal(input.topic, 'Centralized publishing')
  assert.deepEqual(input.keywords, ['cms'])
  assert.equal(input.language, 'en')
  assert.throws(() => validateAiBlogInput({ action: 'publish', siteKey: 'aheadterra' }), (error) => error.code === 'invalid_action')
  assert.throws(() => normalizeAiBlogOutput({ draft: { title: 'Incomplete' } }, input), (error) => error.code === 'invalid_provider_output')

  const result = await generateAiBlogContent(input, {
    env: {
      AI_BLOG_API_KEY: 'test-key',
      AI_BLOG_API_URL: 'https://ai.example.test/chat',
      AI_BLOG_MODEL: 'test-model',
    },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://ai.example.test/chat')
      assert.equal(options.headers.Authorization, 'Bearer test-key')
      const body = JSON.parse(options.body)
      assert.equal(body.model, 'test-model')
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify(generatedDraft) } }],
          usage: { prompt_tokens: 12, completion_tokens: 34, total_tokens: 46 },
        }),
      }
    },
  })
  assert.equal(result.output.draft.title, generatedDraft.draft.title)
  assert.deepEqual(result.usage, { inputTokens: 12, outputTokens: 34, totalTokens: 46 })

  const geminiResult = await generateAiBlogContent(input, {
    env: { GEMINI_API_KEY: 'gemini-key' },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions')
      assert.equal(options.headers.Authorization, 'Bearer gemini-key')
      assert.equal(JSON.parse(options.body).model, 'gemini-2.5-flash')
      return {
        ok: true,
        status: 200,
        json: async () => ({ model: 'gemini-available-model', choices: [{ message: { content: JSON.stringify(generatedDraft) } }] }),
      }
    },
  })
  assert.equal(geminiResult.model, 'gemini-available-model')

  const proxyResult = await generateAiBlogContent(input, {
    env: {
      AI_INTERNAL_PROXY_URL: 'https://aheadterra.com/api/internal/ai-blog',
      AI_INTERNAL_PROXY_SECRET: 'proxy-secret',
      AI_VERCEL_AUTOMATION_BYPASS_SECRET: 'bypass-secret',
      AI_BLOG_MODEL: 'gemini-2.5-flash',
    },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://aheadterra.com/api/internal/ai-blog')
      assert.equal(options.headers['x-aheadterra-ai-secret'], 'proxy-secret')
      assert.equal(options.headers['x-vercel-protection-bypass'], 'bypass-secret')
      return {
        ok: true,
        status: 200,
        json: async () => ({ model: 'gemini-available-model', choices: [{ message: { content: JSON.stringify(generatedDraft) } }] }),
      }
    },
  })
  assert.equal(proxyResult.output.draft.title, generatedDraft.draft.title)
})

test('Hindi blog generation is explicitly requested and language-validated', async () => {
  const input = validateAiBlogInput({
    action: 'draft',
    siteKey: 'astro',
    topic: 'ज्योतिष मार्गदर्शन',
    language: 'hi',
  })
  assert.equal(input.language, 'hi')
  const result = await generateAiBlogContent(input, {
    env: { AI_BLOG_API_KEY: 'test-key', AI_BLOG_API_URL: 'https://ai.example.test/chat' },
    fetchImpl: async (_url, options) => {
      const body = JSON.parse(options.body)
      assert.match(body.messages[1].content, /Hindi/)
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify({
            ...generatedDraft,
            draft: {
              ...generatedDraft.draft,
              title: 'सुरक्षित सामग्री प्रबंधन',
              excerpt: 'वेबसाइट संपादन के लिए व्यावहारिक मार्गदर्शन।',
              sections: [{
                heading: 'परिचय',
                paragraphs: ['यह लेख सुरक्षित और स्पष्ट संपादन प्रक्रिया समझाता है।'],
                bullets: ['सामग्री की समीक्षा करें।'],
                quote: 'सतर्क समीक्षा आवश्यक है।',
              }],
            },
          }) } }],
        }),
      }
    },
  })
  assert.equal(result.output.draft.language, 'hi')
  assert.match(result.output.draft.title, /सुरक्षित/)
  assert.throws(() => normalizeAiBlogOutput(generatedDraft, input), (error) => error.code === 'invalid_provider_output')
  const form = mergeAiDraftIntoPostForm({}, result.output, { siteKey: 'astro' })
  assert.equal(form.language, 'hi')
  assert.match(form.slug, /^ai-[a-z0-9]+$/)
  const defaulted = mergeAiDraftIntoPostForm({ language: 'en' }, result.output, { siteKey: 'astro' })
  assert.equal(defaulted.language, 'hi')
})

test('AI draft conversion produces editable Lexical content and never publishes', () => {
  const post = aiDraftToPost({
    ...generatedDraft,
    generationId: 'generation-1',
    model: 'test-model',
  }, {
    siteKey: 'aheadterra',
    featuredImage: 'media-1',
    authorName: 'AheadTerra Admin',
    authorBio: 'Editorial reviewer',
    authorAvatar: 'avatar-1',
  })
  assert.equal(post.status, 'draft')
  assert.equal(post.publishedAt, null)
  assert.equal(post.scheduledAt, null)
  assert.equal(post.aiMetadata.generatedByAI, true)
  assert.equal(post.aiMetadata.reviewApproved, false)
  assert.equal(post.content.root.children[0].type, 'heading')
  assert.equal(post.content.root.children[2].type, 'list')
  assert.equal(post.categories[0].slug, 'technology')
})

test('page AI proposals are bounded, private and shaped for existing editor fields', async () => {
  const input = validateAiPageInput({
    operation: 'rewrite',
    siteKey: 'security',
    pageKey: 'security-home',
    sectionKey: 'page-visual-1',
    selectedText: ' Existing security copy ',
    instruction: 'Make it clearer.',
    language: 'en',
    pagePurpose: 'Security services and practical guidance',
    seoContext: 'SEO title: AheadTerra Security',
    contentStructure: 'Hero with title, subtitle and two links',
  })
  assert.equal(input.selectedText, 'Existing security copy')
  assert.equal(input.pagePurpose, 'Security services and practical guidance')
  assert.throws(() => validateAiPageInput({ operation: 'publish', siteKey: 'aheadterra' }), (error) => error.code === 'invalid_page_action')
  assert.throws(() => normalizeAiPageOutput({ seo: {} }, input), (error) => error.code === 'invalid_provider_output')

  const generated = await generateAiPageContent(input, {
    env: { AI_BLOG_API_KEY: 'test-key', AI_BLOG_API_URL: 'https://ai.example.test/chat' },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://ai.example.test/chat')
      const body = JSON.parse(options.body)
      assert.equal(body.temperature, 0.45)
      assert.equal(body.max_tokens, 2200)
      assert.match(body.messages[1].content, /Existing security copy/)
      assert.match(body.messages[1].content, /AheadTerra Security/)
      return {
        ok: true,
        status: 200,
        json: async () => ({
          model: 'page-model',
          choices: [{ message: { content: JSON.stringify({
            text: 'Clearer professional security copy.',
            section: { heading: 'Unrelated', paragraphs: ['Must not apply'] },
            seo: { metaTitle: 'Unrelated SEO' },
          }) } }],
        }),
      }
    },
  })
  assert.equal(generated.output.text, 'Clearer professional security copy.')
  assert.equal(generated.output.operation, 'rewrite')
  assert.equal(generated.output.section, null)
  assert.equal(generated.output.seo.metaTitle, '')
})

test('page AI new sections normalize to existing reusable block structures', () => {
  const input = validateAiPageInput({
    operation: 'new_section',
    siteKey: 'travel',
    pageKey: 'destinations-india-srinagar',
    sectionKey: 'about',
    language: 'en',
    pagePurpose: 'Travel destination guide',
    sectionText: 'Srinagar destination overview',
  })
  const output = normalizeAiPageOutput({
    section: {
      blockType: 'featuresBlock',
      heading: 'Plan your visit',
      subtitle: 'Practical preparation details.',
      layout: 'grid',
      items: [
        { title: 'Check access', description: 'Confirm local access before departure.', imageSuggestion: 'Srinagar landscape' },
      ],
    },
    imageSuggestions: ['Scenic approved Srinagar destination view'],
  }, input)
  assert.equal(output.section.blockType, 'featuresBlock')
  assert.equal(output.section.items.length, 1)
  assert.equal(output.section.imageSuggestions, undefined)
  assert.deepEqual(output.imageSuggestions, ['Scenic approved Srinagar destination view'])
  assert.equal(output.section.items[0].title, 'Check access')
  const canonical = canonicalizePageBlocks([{
    id: 'travel-ai-1',
    blockType: output.section.blockType,
    blockName: output.section.heading,
    heading: output.section.heading,
    subtitle: output.section.subtitle,
    layout: output.section.layout,
    items: output.section.items.map((item, index) => ({
      id: `travel-ai-item-${index + 1}`,
      ...item,
      image: null,
    })),
  }])
  assert.equal(canonical[0].blockType, 'featuresBlock')
  assert.equal(canonical[0].items[0].title, 'Check access')
})

test('AI blog generation maps into the current Payload form without creating a parallel post', () => {
  const current = {
    siteKey: 'aheadterra',
    title: 'Existing manual title',
    excerpt: 'Existing manual summary',
    content: { root: { type: 'root', children: [] } },
    author: { displayName: 'Manual Author', bio: 'Existing bio' },
    categories: [{ name: 'Manual', slug: 'manual' }],
    tags: [{ name: 'manual' }],
    status: 'draft',
    seo: { metaTitle: 'Existing SEO' },
  }
  const preserved = mergeAiDraftIntoPostForm(current, generatedDraft, {
    generationId: 'generation-form',
    model: 'test-model',
    siteKey: 'astro',
  })
  assert.equal(preserved.title, current.title)
  assert.equal(preserved.author.displayName, 'Manual Author')
  assert.deepEqual(preserved.categories, current.categories)
  assert.equal(preserved.aiMetadata.generationId, 'generation-form')

  const replaced = mergeAiDraftIntoPostForm(current, generatedDraft, {
    generationId: 'generation-form',
    model: 'test-model',
    siteKey: 'astro',
    replaceExisting: true,
  })
  assert.equal(replaced.title, generatedDraft.draft.title)
  assert.equal(replaced.status, 'draft')
  assert.equal(replaced.siteKey, 'astro')
  assert.equal(replaced.language, 'en')
  assert.equal(replaced.content.root.children[0].type, 'heading')
  assert.equal(replaced.seo.metaDescription, generatedDraft.draft.seo.metaDescription)
})

test('AI blog HTTP flow creates audited private drafts and enforces approval', async (t) => {
  const mongo = await MongoMemoryServer.create()
  let payload
  try {
    const config = await buildConfig({
      secret: 'isolated-ai-blog-test-secret',
      db: mongooseAdapter({ url: mongo.getUri() }),
      collections: [
        {
          slug: 'public-media',
          fields: [
            { name: 'altText', type: 'text' },
            { name: 'mimeType', type: 'text' },
            { name: 'url', type: 'text' },
          ],
        },
        VideoAssets,
        Posts,
        AiBlogRuns,
        AiBlogAutomations,
      ],
    })
    payload = await getPayload({ config })
    const image = await payload.create({
      collection: 'public-media',
      overrideAccess: true,
      data: {
        altText: 'AI blog feature',
        mimeType: 'image/webp',
        url: 'https://media.aheadterra.com/aheadterra/media/public/ai.webp',
      },
    })
    const expert = { id: 'expert-1', email: 'expert@example.test', name: 'Expert', role: 'userexpert' }
    const admin = { id: 'admin-1', email: 'admin@example.test', name: 'Admin', role: 'useradmin' }
    const importedFormDraft = await payload.create({
      collection: 'posts',
      user: expert,
      overrideAccess: false,
      data: {
        siteKey: 'aheadterra',
        title: 'Native Payload AI form draft',
        slug: 'native-payload-ai-form-draft',
        excerpt: 'Generated in the active form.',
        featuredImage: image.id,
        content: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Draft body.' }] }] } },
        author: { displayName: 'Expert Writer' },
        status: 'draft',
        aiMetadata: {
          generatedByAI: true,
          generationId: 'native-form-generation',
          model: 'mock-model',
          requiresReview: true,
          reviewApproved: false,
        },
      },
    })
    assert.equal(importedFormDraft.aiMetadata.generatedByAI, true)
    assert.equal(importedFormDraft.aiMetadata.reviewApproved, false)
    const attemptedClear = await payload.update({
      collection: 'posts',
      id: importedFormDraft.id,
      user: expert,
      overrideAccess: false,
      data: { aiMetadata: { generatedByAI: false, requiresReview: false } },
    })
    assert.equal(attemptedClear.aiMetadata.generatedByAI, true)
    assert.equal(attemptedClear.aiMetadata.requiresReview, true)
    await assert.rejects(() => payload.update({
      collection: 'posts',
      id: importedFormDraft.id,
      user: admin,
      overrideAccess: false,
      data: { status: 'published' },
    }), /review approval/)
    const generateImpl = async () => ({
      id: 'generation-live-test',
      model: 'mock-model',
      output: generatedDraft,
      usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 },
    })

    const unauthorized = await handleAiBlogRequest(
      new Request('http://localhost/api/cms-auth/ai-blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'draft', siteKey: 'aheadterra' }),
      }),
      { getPayload: async () => payload },
    )
    assert.equal(unauthorized.status, 401)
    const forbiddenOrigin = await handleAiBlogRequest(
      new Request('http://localhost/api/cms-auth/ai-blog', {
        method: 'POST',
        headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'draft', siteKey: 'aheadterra' }),
      }),
      { getPayload: async () => payload },
    )
    assert.equal(forbiddenOrigin.status, 403)

    const response = await handleAiBlogRequest(
      new Request('http://localhost/api/cms-auth/ai-blog', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer valid-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'draft',
          siteKey: 'aheadterra',
          topic: 'Centralized blog workflow',
          saveAsDraft: true,
          featuredImage: image.id,
          authorName: 'Expert Writer',
        }),
      }),
      {
        getPayload: async () => payload,
        authenticateImpl: async () => ({ ok: true, user: expert }),
        generateImpl,
      },
    )
    assert.equal(response.status, 200)
    const result = await response.json()
    assert.equal(result.savedAsDraft, true)
    assert.equal(result.post.status, 'draft')
    assert.equal(result.post.aiMetadata.generatedByAI, true)
    assert.equal((await payload.find({ collection: 'posts', overrideAccess: false })).totalDocs, 0)

    const expertPageProposal = await handleAiBlogRequest(
      new Request('http://localhost/api/cms-auth/ai-blog', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-token', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'page',
          operation: 'improve',
          siteKey: 'aheadterra',
          pageKey: 'homepage',
          sectionKey: 'hero',
          selectedText: 'Current page copy',
        }),
      }),
      {
        getPayload: async () => payload,
        authenticateImpl: async () => ({ ok: true, user: expert }),
        generatePageImpl: async () => { throw new Error('must not generate') },
      },
    )
    assert.equal(expertPageProposal.status, 403)

    const adminPageProposal = await handleAiBlogRequest(
      new Request('http://localhost/api/cms-auth/ai-blog', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-token', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'page',
          operation: 'improve',
          siteKey: 'aheadterra',
          pageKey: 'homepage',
          sectionKey: 'hero',
          selectedText: 'Current page copy',
        }),
      }),
      {
        getPayload: async () => payload,
        authenticateImpl: async () => ({ ok: true, user: admin }),
        generatePageImpl: async () => ({
          id: 'page-generation-1',
          model: 'mock-model',
          output: { operation: 'improve', text: 'Improved page copy.', section: null, seo: {} },
          usage: { totalTokens: 8 },
        }),
      },
    )
    assert.equal(adminPageProposal.status, 200)
    assert.equal((await adminPageProposal.json()).generated.text, 'Improved page copy.')

    const runs = await payload.find({ collection: 'ai-blog-runs', overrideAccess: true })
    assert.equal(runs.totalDocs, 2)
    assert.equal(runs.docs.every((run) => run.status === 'success'), true)
    assert.ok(runs.docs.some((run) => run.totalTokens === 30))
    assert.ok(runs.docs.some((run) => run.action === 'page_improve'))

    await assert.rejects(() => payload.update({
      collection: 'posts',
      id: result.post.id,
      user: admin,
      overrideAccess: false,
      data: { status: 'published' },
    }), /review approval/)
    const expertAttempt = await payload.update({
      collection: 'posts',
      id: result.post.id,
      user: expert,
      overrideAccess: false,
      data: { status: 'published', aiMetadata: { reviewApproved: true } },
    })
    assert.equal(expertAttempt.status, 'draft')
    assert.equal(expertAttempt.aiMetadata.reviewApproved, false)
    await assert.rejects(() => payload.update({
      collection: 'posts',
      id: result.post.id,
      user: admin,
      overrideAccess: false,
      data: { scheduledAt: new Date(Date.now() - 1000).toISOString() },
    }), /scheduled before administrator review/)

    await payload.update({
      collection: 'posts',
      id: result.post.id,
      user: admin,
      overrideAccess: false,
      data: { aiMetadata: { reviewApproved: true } },
    })
    const published = await payload.update({
      collection: 'posts',
      id: result.post.id,
      user: admin,
      overrideAccess: false,
      data: { status: 'published' },
    })
    assert.equal(published.status, 'published')
    assert.equal(published.aiMetadata.reviewedById, admin.id)
    assert.ok(published.aiMetadata.reviewedAt)
    assert.equal((await payload.find({ collection: 'posts', overrideAccess: false })).totalDocs, 1)
    assert.equal((await publishScheduledBlogPosts(payload, new Date(Date.now() + 1000))).published.length, 0)

    const automation = await payload.create({
      collection: 'ai-blog-automations',
      user: admin,
      overrideAccess: false,
      data: {
        name: 'Weekly workflow article',
        enabled: true,
        siteKey: 'aheadterra',
        topic: 'A new weekly centralized workflow topic',
        audience: 'AheadTerra administrators',
        tone: 'Practical',
        keywords: 'CMS, workflow',
        category: 'Technology',
        length: 'short',
        featuredImage: image.id,
        author: { displayName: 'AheadTerra Automation' },
        cadence: 'weekly',
        nextRunAt: new Date(Date.now() + 60_000).toISOString(),
      },
    })
    await payload.db.collections['ai-blog-automations'].updateOne(
      { _id: automation.id },
      { $set: { nextRunAt: new Date(Date.now() - 1000) } },
    )
    const automated = await runDueAiBlogAutomations(payload, {
      generateImpl: async () => ({
        id: 'automation-generation-1',
        model: 'mock-model',
        output: {
          ...generatedDraft,
          draft: {
            ...generatedDraft.draft,
            title: 'A distinct automated private draft',
          },
        },
        usage: { totalTokens: 42 },
      }),
    })
    assert.equal(automated.created.length, 1)
    assert.equal((await payload.find({ collection: 'posts', overrideAccess: false })).totalDocs, 1)
    const automatedPost = await payload.findByID({
      collection: 'posts',
      id: automated.created[0].postId,
      overrideAccess: true,
    })
    assert.equal(automatedPost.status, 'draft')
    assert.equal(automatedPost.aiMetadata.generatedByAI, true)
    assert.equal(automatedPost.aiMetadata.reviewApproved, false)
    const updatedAutomation = await payload.findByID({
      collection: 'ai-blog-automations',
      id: automation.id,
      overrideAccess: true,
    })
    assert.equal(updatedAutomation.consecutiveFailures, 0)
    assert.ok(new Date(updatedAutomation.nextRunAt).getTime() > Date.now())
  } finally {
    if (payload) await payload.destroy()
    await mongo.stop()
  }
})

test('AI Blog admin control and routes remain integrated without a duplicate editor', async () => {
  const fs = await import('node:fs')
  const posts = fs.readFileSync(new URL('../collections/Posts.ts', import.meta.url), 'utf8')
  const route = fs.readFileSync(new URL('../app/api/cms-auth/ai-blog/route.js', import.meta.url), 'utf8')
  const writer = fs.readFileSync(new URL('../app/components/AiBlogWriter.tsx', import.meta.url), 'utf8')
  const importMap = fs.readFileSync(new URL('../app/(payload)/admin/importMap.js', import.meta.url), 'utf8')
  assert.match(posts, /AiBlogWriter/)
  assert.match(posts, /reviewApproved/)
  assert.match(route, /handleAiBlogRequest/)
  assert.match(writer, /Apply to current Payload form/)
  assert.match(writer, /mergeAiDraftIntoPostForm/)
  assert.match(writer, /Article language/)
  assert.doesNotMatch(writer, /window\.location/)
  assert.doesNotMatch(writer, /status:\s*['"]published/)
  const handler = fs.readFileSync(new URL('../lib/aiBlogHttp.js', import.meta.url), 'utf8')
  assert.match(handler, /bypassConfigured/)
  assert.match(importMap, /AiBlogWriter\.tsx#default/)
  const automationRoute = fs.readFileSync(new URL('../app/api/internal/run-ai-blog-automations/route.js', import.meta.url), 'utf8')
  assert.match(automationRoute, /CRON_SECRET/)
  assert.match(automationRoute, /runDueAiBlogAutomations/)
})
