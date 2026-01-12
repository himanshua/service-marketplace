export default function Head() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "PlanetPulse — Your Focus Area",
    description:
      "Select your birth year to reveal a single, practical focus and one next step you can act on this year.",
    url: "https://aheadterra.com/planetpulse",
  }

  return (
    <>
      <title>PlanetPulse — Your Focus Area</title>
      <meta name="description" content="Select your birth year to reveal a single, practical focus and one next step you can act on this year." />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  )
}
