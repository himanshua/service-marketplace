/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true
  },
  typescript: {
    ignoreBuildErrors: true
  },
  images: {
    domains: ['aheadterra.com'],
  },
  async redirects() {
    return [
      {
        source: '/16',
        destination: '/16-7th-house-marriage-vedic-astrology',
        permanent: true,
      },
      {
        source: '/7th-house-marriage-vedic-astrology',
        destination: '/16-7th-house-marriage-vedic-astrology',
        permanent: true,
      },
      {
        source: '/7th-house-marriage-timing-vedic-astrology',
        destination: '/16-7th-house-marriage-vedic-astrology',
        permanent: true,
      },
      {
        source: '/16-7th-house-marriage-timing-vedic-astrology',
        destination: '/16-7th-house-marriage-vedic-astrology',
        permanent: true,
      },
      {
        source: '/margaret-thatcher-marriage-timing-vedic-astrology',
        destination: '/case-study/margaret-thatcher-marriage-timing-vedic-astrology',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;