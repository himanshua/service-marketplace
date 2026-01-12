export default function Head() {
  // Use a site-relative image by default so the image works in dev and on deploy.
  // If a host is available in env (NEXT_PUBLIC_BASE_URL or VERCEL_URL), build an absolute URL.
  const host = process.env.NEXT_PUBLIC_BASE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
  // Ensure OG image is an absolute, publicly accessible URL so crawlers (Facebook) can fetch it.
  const imageUrl = host ? `${host.replace(/\/$/, '')}/images/focus1.png` : 'https://aheadterra.com/images/focus1.png'

  const pageUrl = host ? `${host.replace(/\/$/, '')}/planetpulse` : 'https://aheadterra.com/planetpulse'

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Your 2026 Focus",
    description:
      "Select your birth year to reveal a single, practical focus and one next step you can act on this year.",
    url: pageUrl,
    image: imageUrl,
  }

  return (
    <>
      <title>Your 2026 Focus</title>
      <meta name="description" content="Select your birth year to reveal a single, practical focus and one next step you can act on this year." />
      <meta name="keywords" content="focus 2026, personal focus, yearly focus, small habit, practical action, self improvement, routines, goal setting" />
      <link rel="canonical" href={pageUrl} />
      <meta name="robots" content="index,follow" />
      <meta property="og:title" content="Your 2026 Focus" />
      <meta property="og:description" content="Select your birth year to reveal a single, practical focus and one next step you can act on this year." />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={pageUrl} />
      <meta property="og:site_name" content="AheadTerra" />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:secure_url" content={imageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:type" content="image/png" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="Your 2026 Focus" />
      <meta name="twitter:description" content="Select your birth year to reveal a single, practical focus and one next step you can act on this year." />
      <meta name="twitter:image" content={imageUrl} />
      <meta name="author" content="AheadTerra" />
      <meta name="theme-color" content="#ffffff" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  )
}
