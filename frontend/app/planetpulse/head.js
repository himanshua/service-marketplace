export default function Head() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Your 2026 Focus",
    description:
      "Select your birth year to reveal a single, practical focus and one next step you can act on this year.",
    url: "https://aheadterra.com/planetpulse",
    image: "https://service-marketplace-7wjzb9iis-himanshuas-projects.vercel.app/images/focus1.png",
  }

  return (
    <>
      <title>Your 2026 Focus</title>
      <meta name="description" content="Select your birth year to reveal a single, practical focus and one next step you can act on this year." />
      <meta name="keywords" content="focus 2026, personal focus, yearly focus, small habit, practical action, self improvement, routines, goal setting" />
      <meta property="og:image" content="https://service-marketplace-7wjzb9iis-himanshuas-projects.vercel.app/images/focus1.png" />
      <meta name="twitter:image" content="https://service-marketplace-7wjzb9iis-himanshuas-projects.vercel.app/images/focus1.png" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  )
}
