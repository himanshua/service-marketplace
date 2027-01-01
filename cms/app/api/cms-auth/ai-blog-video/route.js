import { after } from 'next/server'
import { getPayload } from 'payload'
import config from '../../../../payload.config'
import { handleAiVideoRequest } from '../../../../lib/aiVideoHttp.js'

export const runtime = 'nodejs'
export const maxDuration = 300

export async function POST(request) {
  return handleAiVideoRequest(request, {
    getPayload: () => getPayload({ config }),
    services: {
      scheduleBackground: (fn) => after(fn),
    },
  })
}
