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
        source: '/15',
        destination: '/15-6th-house-ari-bhava-vedic-astrology',
        permanent: true,
      },
      {
        source: '/ari-bhava',
        destination: '/15-6th-house-ari-bhava-vedic-astrology',
        permanent: true,
      },
      {
        source: '/ari-bhava-meaning-6th-house-vedic-astrology',
        destination: '/15-6th-house-ari-bhava-vedic-astrology',
        permanent: true,
      },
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
      {
        source: '/Brihat Parashara Hora Shastra (BPHS)',
        destination: '/bphs-chapter1',
        permanent: true,
      },
      {
        source: '/Brihat%20Parashara%20Hora%20Shastra%20(BPHS)',
        destination: '/bphs-chapter1',
        permanent: true,
      },
      {
        source: '/Brihat%20Parashara%20Hora%20Shastra%20%28BPHS%29',
        destination: '/bphs-chapter1',
        permanent: true,
      },
      {
        source: '/bphs-vedic-marriage-prediction',
        destination: '/bphs-chapter1',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/promo-poster.jpg',
          destination: '/images/promo-poster.jpg',
        },
      ],
    };
  },
};

module.exports = nextConfig;