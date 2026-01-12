export default function Head() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Your 2026 Focus",
    description:
      "Select your birth year to reveal a single, practical focus and one next step you can act on this year.",
    url: "https://aheadterra.com/planetpulse",
  }

  return (
    <>
      <title>Your 2026 Focus</title>
      <meta name="description" content="Select your birth year to reveal a single, practical focus and one next step you can act on this year." />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  )
}
