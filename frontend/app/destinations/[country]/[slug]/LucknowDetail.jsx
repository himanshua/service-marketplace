import Link from "next/link";
import styles from "./LucknowDetail.module.css";

export default function LucknowDetail({ whatsappUrl, related }) {
  const attractions = [
    { name: "Bara Imambara", image: "/images/wiki/destinations/lucknow.jpg", text: "A major Lucknow landmark famous for its grand central hall, Nawabi-era Awadhi architecture and the Bhool Bhulaiya labyrinth." },
    { name: "Rumi Darwaza", image: "/images/rumidarwaza.jpg", text: "An iconic Awadhi gateway near the old city, known for its Mughal-era architectural form and evening views." },
    { name: "British Residency", image: "/images/Residency.jpg", text: "A historic 1857 siege complex of ruins, gardens and preserved structures explaining Lucknow's colonial-era history." },
    { name: "Chota Imambara", image: "/images/wiki/destinations/chota-imambara.jpg", text: "A richly decorated Shia Muslim monument and religious complex in the Hussainabad area." },
    { name: "Ambedkar Memorial Park", image: "/images/wiki/destinations/ambedkar-park.jpg", text: "A large landscaped sandstone memorial and public park dedicated to social reformers and Ambedkarite ideals." },
    { name: "Hazratganj", image: "/images/wiki/destinations/hazratganj.jpg", text: "Lucknow's central shopping and dining district, popular for cafés, boutiques, chikan clothing and an evening city walk." },
  ];

  const experiences = [
    { name: "Awadhi Food", image: "/images/lucknow-awadhi-food.jpg", text: "Taste kebabs, biryani, korma and traditional sweets through a guided old-city food walk." },
    { name: "Old-City Heritage Walk", image: "/images/rumidarwaza.jpg", text: "Explore Chowk, Rumi Darwaza and the Hussainabad heritage zone with time for architecture and local markets." },
    { name: "Chikan Shopping", image: "/images/lucknow-chikan.jpg", text: "Browse Aminabad and Hazratganj for Lucknow chikan embroidery, textiles and local crafts." },
  ];

  const nearby = [
    { name: "Ayodhya", slug: "ayodhya", image: "/images/wiki/destinations/ayodhya.jpg", text: "Uttar Pradesh · Pilgrimage & heritage" },
    { name: "Varanasi", slug: "varanasi", image: "/images/wiki/destinations/varanasi.jpg", text: "Uttar Pradesh · Ghats & cultural heritage" },
    { name: "Agra", slug: "agra", image: "/images/wiki/destinations/agra.jpg", text: "Uttar Pradesh · Mughal heritage" },
  ];

  return (
    <main className="lucknow-detail-page">
      <nav className="lucknow-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Travel Home</Link><span>/</span><Link href="/destinations">Destinations</Link><span>/</span><span>Lucknow</span>
      </nav>

      <section className={styles.hero}>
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

      <section className="lucknow-section">
        <p className="lucknow-kicker">Continue your journey</p>
        <h2>Explore Nearby Destinations</h2>
        <div className="lucknow-nearby-grid">
          {nearby.map((item) => (
            <Link key={item.slug} href={`/destinations/india/${item.slug}`} className="lucknow-nearby-card">
              <img src={item.image} alt={`${item.name}, Uttar Pradesh`} loading="lazy" />
              <div><h3>{item.name}</h3><p>{item.text}</p></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="lucknow-cta-section">
        <p>Personal Local Travel Companion</p>
        <h2>Explore Lucknow with Your Local Travel Companion</h2>
        <div className="lucknow-hero-actions">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="lucknow-btn lucknow-btn-primary">Plan This Trip</a>
          <Link href="/travel-home#travel-enquiry" className="lucknow-btn lucknow-btn-secondary">Send Trip Enquiry</Link>
        </div>
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Photo gallery</p>
        <h2>See Lucknow</h2>
        <div className="lucknow-gallery-grid">
          <figure><img src="/images/wiki/destinations/lucknow.jpg" alt="Historic Lucknow architecture" loading="lazy" /><figcaption>Bara Imambara and historic Lucknow</figcaption></figure>
          <figure><img src="/images/rumidarwaza.jpg" alt="Rumi Darwaza in Lucknow" loading="lazy" /><figcaption>Rumi Darwaza</figcaption></figure>
          <figure><img src="/images/Residency.jpg" alt="British Residency ruins in Lucknow" loading="lazy" /><figcaption>British Residency</figcaption></figure>
          <figure><img src="/images/chaat-to-kebabs.jpg" alt="Lucknow food and local flavours" loading="lazy" /><figcaption>Awadhi food and local flavours</figcaption></figure>
          <figure><img src="/images/wiki/destinations/chota-imambara.jpg" alt="Chota Imambara in Lucknow" loading="lazy" /><figcaption>Chota Imambara</figcaption></figure>
          <figure><img src="/images/wiki/destinations/ambedkar-park.jpg" alt="Ambedkar Memorial Park in Lucknow" loading="lazy" /><figcaption>Ambedkar Memorial Park</figcaption></figure>
          <figure><img src="/images/wiki/destinations/hazratganj.jpg" alt="Hazratganj shopping district in Lucknow" loading="lazy" /><figcaption>Hazratganj</figcaption></figure>
        </div>
      </section>

      <section className="lucknow-section">
        <p className="lucknow-kicker">Frequently asked questions</p>
        <h2>Planning Lucknow</h2>
        <div className="lucknow-plan-grid">
          <details><summary>How many days are enough for Lucknow?</summary><p>Plan 2 days for the major monuments and Awadhi food, or 3 days for a relaxed old-city and surrounding excursion.</p></details>
          <details><summary>What is the best time to visit Lucknow?</summary><p>October to March usually offers cooler and more comfortable weather for walking and outdoor sightseeing.</p></details>
          <details><summary>How can I reach Lucknow?</summary><p>Chaudhary Charan Singh International Airport and Lucknow Junction connect the city by air and rail, with road routes from major Uttar Pradesh and nearby cities.</p></details>
          <details><summary>What transport is practical in Lucknow?</summary><p>Use prepaid or app-based cabs, autos or a reserved commercial vehicle. Confirm fares and route timing, especially for old-city lanes and monument visits.</p></details>
          <details><summary>What should I prioritize in Lucknow?</summary><p>Prioritize Bara Imambara, Rumi Darwaza, the Residency area and an Awadhi food walk, then add Chota Imambara or Hazratganj based on time.</p></details>
          <details><summary>Are monuments open every day?</summary><p>Opening hours and security procedures can vary by monument and public holiday. Confirm current timings directly before travel.</p></details>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            { "@type": "Question", name: "How many days are enough for Lucknow?", acceptedAnswer: { "@type": "Answer", text: "Plan 2 days for the major monuments and Awadhi food, or 3 days for a relaxed old-city and surrounding excursion." } },
            { "@type": "Question", name: "What is the best time to visit Lucknow?", acceptedAnswer: { "@type": "Answer", text: "October to March usually offers cooler and more comfortable weather for walking and outdoor sightseeing." } },
            { "@type": "Question", name: "How can I reach Lucknow?", acceptedAnswer: { "@type": "Answer", text: "Chaudhary Charan Singh International Airport and Lucknow Junction connect the city by air and rail, with road routes from major Uttar Pradesh and nearby cities." } },
            { "@type": "Question", name: "What transport is practical in Lucknow?", acceptedAnswer: { "@type": "Answer", text: "Use prepaid or app-based cabs, autos or a reserved commercial vehicle. Confirm fares and route timing, especially for old-city lanes and monument visits." } },
            { "@type": "Question", name: "What should I prioritize in Lucknow?", acceptedAnswer: { "@type": "Answer", text: "Prioritize Bara Imambara, Rumi Darwaza, the Residency area and an Awadhi food walk, then add Chota Imambara or Hazratganj based on time." } },
            { "@type": "Question", name: "Are monuments open every day?", acceptedAnswer: { "@type": "Answer", text: "Opening hours and security procedures can vary by monument and public holiday. Confirm current timings directly before travel." } },
          ]
        }) }} />
      </section>
    </main>
  );
}
