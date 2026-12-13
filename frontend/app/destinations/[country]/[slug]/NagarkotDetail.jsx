import Link from "next/link";

export default function NagarkotDetail({ item, whatsappUrl }) {
  const attractionNames = item?.attractions?.length
    ? item.attractions
    : ["Nagarkot View Tower", "Nagarkot Panoramic Hiking Trail", "Changu Narayan Temple"];
  const activityNames = item?.activities?.length
    ? item.activities
    : ["Sunrise Himalayan viewing", "Nagarkot nature walk", "Kathmandu Valley excursion"];

  const attractionDescriptions = {
    "Nagarkot View Tower": "A hilltop viewpoint near the village, used for sunrise and broad Himalayan panorama views. Start early, carry warm clothing and confirm cloud conditions before arrival.",
    "Nagarkot Panoramic Hiking Trail": "An established walking route around Nagarkot and the eastern Kathmandu Valley rim, with village landscapes and mountain viewpoints when visibility is clear.",
    "Changu Narayan Temple": "A nearby UNESCO-listed Vishnu temple in Changunarayan Municipality, reached as an additional half-day heritage excursion from Nagarkot.",
  };

  const experienceDescriptions = {
    "Sunrise Himalayan viewing": "Arrive before sunrise at a sheltered viewpoint and watch for sunrise light over the Himalayan ranges. Visibility is weather-dependent and Everest is not guaranteed.",
    "Nagarkot nature walk": "Walk a selected village or panoramic trail with a local guide, allowing enough time for uneven terrain, tea stops and the return transfer.",
    "Kathmandu Valley excursion": "Combine Nagarkot with Changu Narayan, Bhaktapur or Kathmandu when road time and opening arrangements allow a complete valley circuit.",
  };

  const attractionImages = {
    "Nagarkot View Tower": "/images/wiki/destinations/nagarkot.jpg",
    "Nagarkot Panoramic Hiking Trail": "/images/destinations/nagarkot-ridge.jpg",
    "Changu Narayan Temple": "/images/destinations/changu-narayan-nagarkot.jpg",
  };

  const attractions = attractionNames.slice(0, 3).map((name) => ({
    name,
    image: attractionImages[name] || "/images/destinations/nagarkot-morning-view.jpg",
    text: attractionDescriptions[name] || `Explore ${name} as part of a practical Nagarkot itinerary. Confirm access, opening times and local conditions before travel.`,
  }));

  const experienceImages = {
    "Sunrise Himalayan viewing": "/images/destinations/nagarkot-himalayas.jpg",
    "Nagarkot nature walk": "/images/destinations/nagarkot-morning-view.jpg",
    "Kathmandu Valley excursion": "/images/wiki/destinations/kathmandu.jpg",
  };

  const experiences = activityNames.slice(0, 3).map((name) => ({
    name,
    image: experienceImages[name] || "/images/destinations/nagarkot-ridge.jpg",
    text: experienceDescriptions[name] || `Add ${name.toLowerCase()} to your Nagarkot plan and arrange the route, guide and weather check in advance.`,
  }));

  const nearby = [
    { name: "Kathmandu", slug: "kathmandu", image: "/images/wiki/destinations/kathmandu.jpg", text: "Bagmati Province · Temple squares and valley culture" },
    { name: "Bhaktapur", slug: "bhaktapur", image: "/images/wiki/destinations/bhaktapur.jpg", text: "Bagmati Province · Newar heritage and Durbar Square" },
    { name: "Patan", slug: "patan", image: "/images/wiki/destinations/patan.jpg", text: "Bagmati Province · Durbar Square and traditional crafts" },
  ];

  const faqs = [
    { question: "How many days are enough for Nagarkot?", answer: "One night and one full sunrise is comfortable for most visits. Allow 1–2 days for the viewpoints and a short hike; add a separate day for Changu Narayan or Bhaktapur." },
    { question: "What is the usual best time to visit Nagarkot?", answer: "October to April commonly offers clearer mountain and valley visibility. Winter can be cold at sunrise, while monsoon clouds and rain often limit views." },
    { question: "Can Mount Everest be seen from Nagarkot?", answer: "Mount Everest may be visible on exceptionally clear days, but it is not guaranteed. Other Himalayan ranges and the Kathmandu Valley are more consistently worth planning around." },
    { question: "How can I reach Nagarkot from Kathmandu?", answer: "Nagarkot is about 32 km east of Kathmandu. A pre-arranged taxi or vehicle is the easiest option; allow extra time for Kathmandu traffic and confirm the return route before departure." },
    { question: "What should I do in Nagarkot?", answer: "Prioritize an early viewpoint visit, an easy panoramic walk, warm hill-station refreshments and an optional excursion to Changu Narayan or Bhaktapur." },
    { question: "Is Nagarkot suitable for a sunrise walk or hike?", answer: "Yes, but choose the route for current weather and fitness. Trails can be uneven or muddy, especially after rain, so use local guidance and carry a light, footwear and rain protection." },
  ];

  return (
    <main className="lucknow-detail-page">
      <nav className="lucknow-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Travel Home</Link><span>/</span><Link href="/destinations">Destinations</Link><span>/</span><span>Nagarkot</span>
      </nav>

      <section className="lucknow-hero">
        <img
          src="/images/wiki/destinations/nagarkot.jpg"
          alt="Himalayan sunrise panorama and ridge views at Nagarkot, Bagmati Province"
          width={1600}
          height={900}
          fetchPriority="high"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            marginInline: "auto",
            objectFit: "cover",
            objectPosition: "50% 50%",
            transform: "none",
          }}
        />
        <div className="lucknow-hero-overlay" />
        <div className="lucknow-hero-copy">
          <p>Bagmati Province · Nepal · Approx. 2,175 m</p>
          <h1>Explore Nagarkot</h1>
          <p>Watch the Himalayas at sunrise, walk the eastern rim of the Kathmandu Valley and combine a peaceful hill stay with nearby Newar heritage.</p>
          <div className="lucknow-hero-actions">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="lucknow-btn lucknow-btn-primary">Plan This Trip</a>
            <Link href="/travel-home#travel-home-form" className="lucknow-btn lucknow-btn-secondary">Send Trip Enquiry</Link>
          </div>
        </div>
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Highland landmarks</p>
        <h2>Popular Attractions</h2>
        <div className="lucknow-card-grid">
          {attractions.map((entry) => (
            <article className="lucknow-card" key={entry.name}>
              <div className="lucknow-card-image"><img src={entry.image} alt={entry.name} loading="lazy" /></div>
              <div className="lucknow-card-body"><h3>{entry.name}</h3><p>{entry.text}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Local highland experiences</p>
        <h2>Things to Experience</h2>
        <div className="lucknow-card-grid">
          {experiences.map((entry) => (
            <article className="lucknow-card" key={entry.name}>
              <div className="lucknow-card-image"><img src={entry.image} alt={entry.name} loading="lazy" /></div>
              <div className="lucknow-card-body"><h3>{entry.name}</h3><p>{entry.text}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Before you travel</p>
        <h2>Nagarkot Travel Planning Guide</h2>
        <div className="lucknow-plan-grid">
          <article><h3>Best Time to Visit</h3><p>October to April usually provides the clearest mountain outlook and comfortable walking weather. Winter mornings can be cold. Monsoon clouds and rain often reduce visibility.</p></article>
          <article><h3>Suggested Duration</h3><p>Plan 1–2 days. An overnight stay allows a sunset or sunrise visit and an unhurried hill walk; combine a longer valley visit with Bhaktapur or Kathmandu.</p></article>
          <article><h3>How to Reach</h3><p>Reach from Kathmandu by road, about 32 km depending on route and traffic. Tribhuvan International Airport is the principal air gateway; confirm the final road transfer and return timing.</p></article>
          <article><h3>Local Transportation</h3><p>Use a licensed taxi or pre-arranged commercial vehicle for the hill approach and nearby excursions. Confirm parking, waiting time and fares before travel; hiking requires suitable walking gear.</p></article>
        </div>
        <div className="lucknow-itinerary">
          <h3>A Simple 1–2 Day Itinerary</h3>
          <ol><li><strong>Day 1:</strong> Drive from Kathmandu, check in, visit the Nagarkot viewpoint near sunset and dine locally.</li><li><strong>Day 2:</strong> Start for the sunrise viewpoint, walk a weather-approved panoramic or nature trail, then depart via Changu Narayan or Bhaktapur if time permits.</li></ol>
        </div>
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Frequently asked questions</p>
        <h2>Planning Nagarkot</h2>
        <div className="lucknow-plan-grid">
          {faqs.map((faq) => (
            <article key={faq.question}><h3>{faq.question}</h3><p>{faq.answer}</p></article>
          ))}
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
        }) }} />
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Continue your journey</p>
        <h2>Explore Nearby Destinations</h2>
        <div className="lucknow-nearby-grid">
          {nearby.map((entry) => (
            <Link key={entry.slug} href={`/destinations/nepal/${entry.slug}`} className="lucknow-nearby-card">
              <img src={entry.image} alt={`${entry.name}, Bagmati Province, Nepal`} loading="lazy" />
              <div><h3>{entry.name}</h3><p>{entry.text}</p></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="lucknow-cta-section">
        <p>Personal Local Travel Companion</p>
        <h2>Explore Nagarkot with Your Local Travel Companion</h2>
        <div className="lucknow-hero-actions">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="lucknow-btn lucknow-btn-primary">Plan This Trip</a>
          <Link href="/travel-home#travel-enquiry" className="lucknow-btn lucknow-btn-secondary">Send Trip Enquiry</Link>
        </div>
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Photo gallery</p>
        <h2>See Nagarkot</h2>
        <div className="lucknow-gallery-grid">
          <figure><img src="/images/destinations/nagarkot-morning-view.jpg" alt="Morning Himalayan view over the Nagarkot hill landscape" loading="lazy" /><figcaption>Morning view over Nagarkot</figcaption></figure>
          <figure><img src="/images/destinations/nagarkot-himalayas.jpg" alt="Himalayan mountain panorama seen from Nagarkot viewpoint terrace" loading="lazy" /><figcaption>Nagarkot Himalayan panorama</figcaption></figure>
          <figure><img src="/images/destinations/nagarkot-ridge.jpg" alt="Terraced hillside and Kathmandu Valley landscape from Nagarkot ridge" loading="lazy" /><figcaption>Nagarkot ridge and valley view</figcaption></figure>
          <figure><img src="/images/wiki/destinations/nagarkot.jpg" alt="Sunrise above the Himalayan ranges near Nagarkot, Nepal" loading="lazy" /><figcaption>Sunrise near Nagarkot</figcaption></figure>
        </div>
      </section>
    </main>
  );
}
