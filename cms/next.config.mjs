import { withPayload } from '@payloadcms/next/withPayload'

const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['ws'],
  outputFileTracingIncludes: {
    '/api/cms-auth/ai-blog-video': [
      './node_modules/ffmpeg-static/ffmpeg',
      './node_modules/ffmpeg-static/ffmpeg.exe',
      './assets/fonts/**',
    ],
  },
}

export default withPayload(nextConfig)
