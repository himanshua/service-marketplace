const PUBLIC_PREFIX = 'aheadterra/media/public/'

function badRequest(message) {
  return new Response(message, {
    status: 400,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

function notFound() {
  return new Response('Not Found', {
    status: 404,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

function repeatedlyDecode(value) {
  let decoded = value
  for (let index = 0; index < 4; index += 1) {
    if (!/%[0-9a-f]{2}/i.test(decoded)) break
    let next
    try {
      next = decodeURIComponent(decoded)
    } catch (_error) {
      return null
    }
    if (next === decoded) break
    decoded = next
  }

  if (/%[0-9a-f]{2}/i.test(decoded)) return null
  return decoded
}

export function resolvePublicObjectKey(requestUrl) {
  if (typeof requestUrl !== 'string' || requestUrl.includes('\\')) return null

  let url
  try {
    url = new URL(requestUrl)
  } catch (_error) {
    return null
  }

  if (!url.pathname.startsWith('/')) return null

  const authorityStart = requestUrl.indexOf('://')
  if (authorityStart < 0) return null
  const afterAuthority = requestUrl.slice(authorityStart + 3)
  const slashIndex = afterAuthority.indexOf('/')
  if (slashIndex < 0) return null
  const rawPath = afterAuthority.slice(slashIndex).split(/[?#]/, 1)[0]
  if (rawPath.includes('\\') || /%(?:2f|5c|252f|255c)/i.test(rawPath)) return null

  const decoded = repeatedlyDecode(rawPath)
  if (!decoded || decoded.includes('\\')) return null
  if (/[%\u0000-\u001f\u007f]/.test(decoded)) return null

  if (decoded === '/' || decoded.startsWith('//')) return null

  const relativePath = decoded.slice(1)
  if (!relativePath || /[\u0000-\u001f\u007f]/.test(relativePath)) return null
  if (/^aheadterra\/media\/(?:private|public)(?:\/|$)/i.test(relativePath)) return null

  const segments = relativePath.split('/')
  if (segments.length === 0 || segments.some((segment) => !segment || segment === '.' || segment === '..')) return null
  if (relativePath.includes('//') || segments.some((segment) => segment.includes('\\'))) return null

  return `${PUBLIC_PREFIX}${segments.join('/')}`
}

function formatEtag(value) {
  if (typeof value !== 'string' || !value) return null
  return value.startsWith('"') ? value : `"${value}"`
}

function buildHeaders(object, method) {
  const headers = new Headers()

  if (object && typeof object.writeHttpMetadata === 'function') {
    object.writeHttpMetadata(headers)
  } else {
    const contentType = object?.httpMetadata?.contentType || 'application/octet-stream'
    headers.set('Content-Type', contentType)
  }

  if (typeof object?.size === 'number') {
    headers.set('Content-Length', String(object.size))
  }

  const etag = formatEtag(object?.httpEtag || object?.etag)
  if (etag) headers.set('ETag', etag)

  headers.set('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400')
  headers.set('X-Content-Type-Options', 'nosniff')

  return headers
}

export async function handleRequest(request, env) {
  const method = request.method.toUpperCase()
  if (method !== 'GET' && method !== 'HEAD') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: {
        Allow: 'GET, HEAD',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  if (!env || typeof env.MEDIA_BUCKET?.get !== 'function') {
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  const key = resolvePublicObjectKey(request.url)
  if (!key) {
    return badRequest('Invalid public media path')
  }

  try {
    const object = method === 'HEAD'
      ? await env.MEDIA_BUCKET.head(key)
      : await env.MEDIA_BUCKET.get(key)

    if (!object) return notFound()

    const headers = buildHeaders(object, method)
    if (method === 'HEAD') {
      return new Response(null, { status: 200, headers })
    }

    return new Response(object.body, { status: 200, headers })
  } catch (_error) {
    return new Response('Internal Server Error', {
      status: 500,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }
}

export default {
  fetch(request, env) {
    return handleRequest(request, env)
  },
}
