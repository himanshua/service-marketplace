import { withPayload } from '@payloadcms/next/withPayload'

const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['ws'],
}

export default withPayload(nextConfig)
