import { withPayload } from '@payloadcms/next/withPayload'

const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['node-edge-tts', '@gradio/client', 'ffmpeg-static', 'googleapis'],
}

export default withPayload(nextConfig)
