import Link from "next/link";

export default function LucknowDetail({ whatsappUrl, related }) {
  const attractions = [
    { name: "Bara Imambara", image: "/images/wiki/destinations/lucknow.jpg", text: "A major Lucknow landmark known for its large central hall, Mughal-era architecture and the Bhool Bhulaiya passage complex." },
    { name: "Rumi Darwaza", image: "/images/rumidarwaza.jpg", text: "An iconic 18th-century gateway between historic Chowk and the old city, especially distinctive in evening light." },
    { name: "Chota Imambara", image: "/images/rumidarwaza.jpg", text: "A notable Shia Muslim place of worship with decorative architecture, interiors and a historic presence beside Hussainabad." },
  ];

  const experiences = [
    { name: "Awadhi Food", image: "/images/chaat-to-kebabs.jpg", text: "Try the city's kebabs, biryani, korma, kulfi and traditional sweets through a well-paced local food walk." },
    { name: "Heritage Walk", image: "/images/wiki/destinations/lucknow.jpg", text: "Explore the old-city lanes, historic gateways and architecture around Chowk and the Hussainabad heritage zone." },
    { name: "Local Markets", image: "/images/rumidarwaza.jpg", text: "Visit Aminabad and Hazratganj for textiles, chikan embroidery, handicrafts and local shopping." },
  ];

  return (
    <main className="lucknow-detail-page">
      <nav className="lucknow-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Travel Home</Link><span>/</span><Link href="/destinations">Destinations</Link><span>/</span><span>Lucknow</span>
      </nav>

      <section className="lucknow-hero">
        <img src="/images/wiki/destinations/lucknow.jpg" alt="Bara Imambara and historic architecture in Lucknow, Uttar Pradesh" width={1600} height={900} fetchPriority="high" />
        <div className="lucknow-hero-overlay" />
        <div className="lucknow-hero-copy">
          <p>Uttar Pradesh · India</p>
          <h1>Explore Lucknow</h1>
          <p>Discover Nawabi heritage, famous Awadhi cuisine and graceful old-city architecture with a personally planned Lucknow visit.</p>
          <div className="lucknow-hero-actions">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="lucknow-btn lucknow-btn-primary">Plan This Trip</a>
            <Link href="/travel-home#travel-home-form" className="lucknow-btn lucknow-btn-secondary">Send Trip Enquiry</Link>
          </div>
        </div>
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Historic landmarks</p>
        <h2>Popular Places to Visit</h2>
        <div className="lucknow-card-grid">
          {attractions.map((item) => (
            <article className="lucknow-card" key={item.name}>
              <div className="lucknow-card-image"><img src={item.image} alt={item.name} loading="lazy" /></div>
              <div className="lucknow-card-body"><h3>{item.name}</h3><p>{item.text}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="lucknow-section lucknow-experience-section">
        <p className="lucknow-kicker">Local culture</p>
        <h2>Things to Experience</h2>
        <div className="lucknow-card-grid">
          {experiences.map((item) => (
            <article className="lucknow-card" key={item.name}>
              <div className="lucknow-card-image"><img src={item.image} alt={item.name} loading="lazy" /></div>
              <div className="lucknow-card-body"><h3>{item.name}</h3><p>{item.text}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Before you travel</p>
        <h2>Lucknow Travel Planning Guide</h2>
        <div className="lucknow-plan-grid">
          <article><h3>Best Time to Visit</h3><p>October to March usually offers the most comfortable weather for walking and outdoor sightseeing.</p></article>
          <article><h3>Suggested Duration</h3><p>Plan around 2 days for major monuments and local food, or 3 days for a relaxed city and surrounding circuit.</p></article>
          <article><h3>How to Reach</h3><p>Chaudhary Charan Singh International Airport and Lucknow Junction connect the city by air and rail. Trains and buses also connect major UP and neighbouring cities.</p></article>
          <article><h3>Local Transportation</h3><p>Use prepaid or app-based cabs, autos and local transport. Confirm routes and fares before travel; a local guide can help plan an efficient circuit.</p></article>
        </div>
        <div className="lucknow-itinerary">
          <h3>A Simple 2-Day Itinerary</h3>
          <ol><li><strong>Day 1:</strong> Bara Imambara, Rumi Darwaza, Chowk and an evening Awadhi food walk.</li><li><strong>Day 2:</strong> Chota Imambara, Hussainabad area, Ambedkar Memorial Park or British Residency, followed by Hazratganj shopping.</li></ol>
        </div>
      </section>

      {related.length > 0 && (
        <section className="lucknow-section">
          <p className="lucknow-kicker">Continue your journey</p>
          <h2>Explore Nearby Destinations</h2>
          <div className="lucknow-nearby-grid">
            {related.map((item) => (
              <Link key={`${item.country}-${item.slug}`} href={`/destinations/${item.country}/${item.slug}`} className="lucknow-nearby-card">
                <img src={item.image || "/images/wiki/destinations/lucknow.jpg"} alt={`${item.name}, ${item.stateOrProvince}`} loading="lazy" />
                <div><h3>{item.name}</h3><p>{item.stateOrProvince} · {item.countryName}</p></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="lucknow-cta-section">
        <p>Personal Local Travel Companion</p>
        <h2>Explore Lucknow with Your Local Travel Companion</h2>
        <div className="lucknow-hero-actions">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="lucknow-btn lucknow-btn-primary">Plan This Trip</a>
          <Link href="/travel-home#travel-enquiry" className="lucknow-btn lucknow-btn-secondary">Send Trip Enquiry</Link>
        </div>
      </section>
    </main>
  );
}
