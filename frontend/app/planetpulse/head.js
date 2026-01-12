export default function Head() {
  // Use a site-relative image by default so the image works in dev and on deploy.
  // If a host is available in env (NEXT_PUBLIC_BASE_URL or VERCEL_URL), build an absolute URL.
  const host = process.env.NEXT_PUBLIC_BASE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
  const imageUrl = host ? `${host.replace(/\/$/, '')}/images/focus1.png` : '/images/focus1.png'

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Your 2026 Focus",
    description:
      "Select your birth year to reveal a single, practical focus and one next step you can act on this year.",
    url: host ? `${host.replace(/\/$/, '')}/planetpulse` : 'https://aheadterra.com/planetpulse',
    image: imageUrl,
  }

  return (
    <>
      <title>Your 2026 Focus</title>
      <meta name="description" content="Select your birth year to reveal a single, practical focus and one next step you can act on this year." />
      <meta name="keywords" content="focus 2026, personal focus, yearly focus, small habit, practical action, self improvement, routines, goal setting" />
      <meta property="og:image" content={imageUrl} />
      <meta name="twitter:image" content={imageUrl} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  )
}
