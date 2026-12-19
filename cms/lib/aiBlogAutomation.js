import { generateAiBlogContent, saveAiPrivateDraft, validateAiBlogInput } from './aiBlog.js'

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

export function validateAiBlogAutomationSchedule(data) {
  if (data?.enabled && data?.nextRunAt && new Date(data.nextRunAt).getTime() < Date.now()) {
    throw new Error('The next AI generation time must be in the future.')
  }
  if (data?.enabled === false) return data
  return data
}

function nextRun(cadence, from = Date.now()) {
  return new Date(from + (cadence === 'daily' ? DAY_MS : 7 * DAY_MS)).toISOString()
}

function automationKeywords(value) {
  return String(value || '').split(',').map((entry) => entry.trim()).filter(Boolean).slice(0, 12)
}

export async function runDueAiBlogAutomations(payload, {
  now = new Date(),
  generateImpl = generateAiBlogContent,
  limit = 5,
} = {}) {
  const result = await payload.find({
    collection: 'ai-blog-automations',
    overrideAccess: true,
    where: {
      and: [
        { enabled: { equals: true } },
        { nextRunAt: { less_than_equal: now.toISOString() } },
      ],
    },
    sort: 'nextRunAt',
    limit,
    depth: 0,
  })
  const created = []
  const failures = []

  for (const automation of result.docs) {
    try {
      const input = validateAiBlogInput({
        action: 'draft',
        siteKey: automation.siteKey,
        topic: automation.topic,
        audience: automation.audience,
        tone: automation.tone,
        keywords: automationKeywords(automation.keywords),
        category: automation.category,
        length: automation.length,
      })
      const generated = await generateImpl(input)
      const user = {
        id: String(automation.createdById || 'automation'),
        email: String(automation.createdByEmail || 'admin@aheadterra.com'),
        name: String(automation.author?.displayName || 'AheadTerra'),
        role: 'useradmin',
      }
      const post = await saveAiPrivateDraft(payload, user, {
        siteKey: automation.siteKey,
        featuredImage: automation.featuredImage,
        authorName: automation.author?.displayName,
        authorBio: automation.author?.bio,
        authorAvatar: automation.author?.avatar,
      }, {
        ...generated.output,
        generationId: generated.id,
        model: generated.model,
      })
      await payload.create({
        collection: 'ai-blog-runs',
        overrideAccess: true,
        data: {
          generationId: generated.id,
          action: 'draft',
          siteKey: automation.siteKey,
          status: 'success',
          model: generated.model,
          inputTokens: generated.usage?.inputTokens || 0,
          outputTokens: generated.usage?.outputTokens || 0,
          totalTokens: generated.usage?.totalTokens || 0,
          requestedById: user.id,
          requestedByEmail: user.email,
          automationId: String(automation.id),
        },
      })
      await payload.update({
        collection: 'ai-blog-automations',
        id: automation.id,
        overrideAccess: true,
        data: {
          nextRunAt: nextRun(automation.cadence, now.getTime()),
          lastRunAt: now.toISOString(),
          lastPost: post.id,
          lastError: '',
          consecutiveFailures: 0,
        },
      })
      created.push({ automationId: String(automation.id), postId: String(post.id), slug: post.slug })
    } catch (error) {
      const failureCount = Number(automation.consecutiveFailures || 0) + 1
      await payload.create({
        collection: 'ai-blog-runs',
        overrideAccess: true,
        data: {
          generationId: `automation-${automation.id}-${now.getTime()}`,
          action: 'draft',
          siteKey: automation.siteKey,
          status: 'failed',
          model: process.env.AI_BLOG_MODEL || 'configured-provider',
          requestedById: String(automation.createdById || 'automation'),
          requestedByEmail: String(automation.createdByEmail || 'admin@aheadterra.com'),
          errorCode: error?.code || 'ai_automation_failed',
          automationId: String(automation.id),
        },
      }).catch(() => null)
      await payload.update({
        collection: 'ai-blog-automations',
        id: automation.id,
        overrideAccess: true,
        data: {
          nextRunAt: new Date(now.getTime() + HOUR_MS).toISOString(),
          lastRunAt: now.toISOString(),
          lastError: String(error?.message || 'Unable to generate AI draft.').slice(0, 500),
          consecutiveFailures: failureCount,
          enabled: failureCount < 3,
        },
      }).catch(() => null)
      failures.push({ automationId: String(automation.id), retryScheduled: failureCount < 3 })
    }
  }

  return { due: result.totalDocs, created, failures }
}
