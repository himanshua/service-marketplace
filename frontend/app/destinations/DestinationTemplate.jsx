import Link from "next/link";
import styles from "./DestinationTemplate.module.css";

function isValidImageSrc(value) {
  if (typeof value !== "string") return false;
  const src = value.trim();
  if (!src) return false;
  if (/^(?:javascript|data|blob):/i.test(src)) return false;
  if (/^https?:\/\//i.test(src)) {
    try {
      const url = new URL(src);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }
  if (src.startsWith("/")) return /^\/[^\s]+$/.test(src);
  return /^(?:images\/|public\/)[^\s]+$/i.test(src);
}

function uniqueKeys(items, prefix, getIdentity) {
  const seen = new Map();
  return (Array.isArray(items) ? items : []).map((item, position) => {
    const identity = String(getIdentity(item) || item?.name || item?.title || `${prefix}-${position}`).trim();
    const count = (seen.get(identity) || 0) + 1;
    seen.set(identity, count);
    return `${prefix}-${identity || position}-${count}`;
  });
}

function normalizeSlug(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/^\/+|\/+$/g, "").toLowerCase();
}

export default function DestinationTemplate({
  item: itemProp,
  whatsappUrl,
  hero,
  attractions,
  experiences,
  gallery,
  nearby,
  planning,
  itinerary,
  faqs,
}) {
  const item = itemProp && typeof itemProp === "object" ? itemProp : {};
  const safeAttractions = Array.isArray(attractions) ? attractions : [];
  const safeExperiences = Array.isArray(experiences) ? experiences : [];
  const rawGallery = Array.isArray(gallery) ? gallery : [];
  const safeGallery = rawGallery.filter((photo) => photo && isValidImageSrc(photo.src));
  const safeNearby = Array.isArray(nearby) ? nearby : [];
  const safePlanning = planning && typeof planning === "object" ? planning : {};
  const safeItinerary = Array.isArray(itinerary) ? itinerary.filter((line) => typeof line === "string" && line.trim()) : [];
  const safeFaqs = Array.isArray(faqs) ? faqs.filter((faq) => faq && typeof faq.question === "string" && typeof faq.answer === "string" && faq.question.trim() && faq.answer.trim()) : [];

  const destinationName = typeof item.name === "string" && item.name.trim() ? item.name.trim() : "Destination";
  const countryName = typeof item.countryName === "string" && item.countryName.trim() ? item.countryName.trim() : "India or Nepal";
  const stateName = typeof item.stateOrProvince === "string" && item.stateOrProvince.trim() ? item.stateOrProvince.trim() : "Region";
  const overview = typeof item.overview === "string" && item.overview.trim()
    ? item.overview.trim()
    : `Discover ${destinationName} with a personally planned route and local travel support.`;
  const duration = typeof item.durationEstimate === "string" && item.durationEstimate.trim()
    ? item.durationEstimate.trim()
    : "Duration available on request";
  const heroTitle = typeof hero?.title === "string" && hero.title.trim() ? hero.title.trim() : `Explore ${destinationName}`;
  const heroDescription = typeof hero?.description === "string" && hero.description.trim() ? hero.description.trim() : overview;
  const heroImage = isValidImageSrc(hero?.image) ? hero.image.trim() : (isValidImageSrc(item.image) ? item.image.trim() : null);
  const heroAlt = typeof hero?.alt === "string" && hero.alt.trim()
    ? hero.alt.trim()
    : `${destinationName}, ${stateName}`;

  const safeWhatsappUrl = typeof whatsappUrl === "string" && /^https?:\/\//i.test(whatsappUrl.trim())
    ? whatsappUrl.trim()
    : `https://wa.me/919336254564?text=${encodeURIComponent(`Hello Himanshu, I am interested in planning a trip to ${destinationName}. Please share available options and an estimate.`)}`;

  const attractionKeys = uniqueKeys(safeAttractions, "attraction", (entry) =>
    `${entry?.id || ""}|${entry?.name || ""}|${entry?.category || ""}|${entry?.image || ""}`
  );
  const experienceKeys = uniqueKeys(safeExperiences, "experience", (entry) =>
    `${entry?.id || ""}|${entry?.name || ""}|${entry?.category || ""}|${entry?.image || ""}`
  );
  const galleryKeys = uniqueKeys(safeGallery, "gallery", (entry) =>
    `${entry?.id || ""}|${entry?.src || ""}|${entry?.caption || ""}|${entry?.alt || ""}`
  );

  const safeValidNearby = safeNearby.filter((candidate) => {
    if (!candidate || typeof candidate !== "object") return false;
    const country = typeof candidate.country === "string" ? candidate.country.trim().toLowerCase() : "";
    const slug = normalizeSlug(candidate.slug);
    return ["india", "nepal"].includes(country) && /^[a-z0-9-]+$/i.test(slug);
  });
  const validNearbyKeys = uniqueKeys(safeValidNearby, "valid-nearby", (entry) =>
    `${entry?.id || ""}|${entry?.country || ""}|${entry?.slug || ""}|${entry?.name || ""}`
  );
  const itineraryKeys = uniqueKeys(safeItinerary, "itinerary", (line) => line);
  const faqKeys = uniqueKeys(safeFaqs, "faq", (faq) => faq.question);

  return (
    <main className={styles.page}>
      <nav data-cms-section="navigation" className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href="/">Travel Home</Link>
        <span>/</span>
        <Link href="/destinations">Destinations</Link>
        <span>/</span>
        <span>{destinationName}</span>
      </nav>

      <section data-cms-section="hero" className={styles.hero}>
        {heroImage ? (
          <img data-cms-field="image" src={heroImage} alt={heroAlt} width={1600} height={900} fetchPriority="high" />
        ) : (
          <div className={styles.heroPlaceholder} aria-hidden="true" />
        )}
        <div className={styles.heroOverlay} />
        <div className={styles.heroCopy}>
          <p>{stateName} · {countryName}</p>
          <h1 data-cms-field="title">{heroTitle}</h1>
          <p data-cms-field="subtitle">{heroDescription}</p>
          <div className={styles.actions}>
            <a data-cms-field="cta-href" href={safeWhatsappUrl} target="_blank" rel="noopener noreferrer" className={`${styles.btn} ${styles.btnPrimary}`}><span data-cms-field="cta-label">Plan This Trip</span></a>
            <Link href="/travel-home#travel-home-form" className={`${styles.btn} ${styles.btnSecondary}`}>Send Trip Enquiry</Link>
          </div>
        </div>
      </section>

      {safeAttractions.length > 0 && (
        <section data-cms-section="attractions" className={styles.section}>
          <p className={styles.kicker}>Places to visit</p>
          <h2>Popular Attractions</h2>
          <div data-cms-repeatable="attractions" className={`${styles.cardGrid} ${safeAttractions.length === 1 ? styles.singleCardGrid : ""}`}>
            {safeAttractions.map((attraction, index) => {
              const name = typeof attraction?.name === "string" && attraction.name.trim() ? attraction.name.trim() : "Local attraction";
              const description = typeof attraction?.description === "string" && attraction.description.trim() ? attraction.description.trim() : "Details available on request from your local travel companion.";
              const image = isValidImageSrc(attraction?.image) ? attraction.image.trim() : null;
              return (
                <article className={styles.card} key={attractionKeys[index]}>
                  {image ? (
                    <div className={styles.cardImage}><img src={image} alt={name} loading="lazy" /></div>
                  ) : (
                    <div className={styles.cardImagePlaceholder} aria-label={`${name} image unavailable`} />
                  )}
                  <div className={styles.cardBody}>
                    <h3>{name}</h3>
                    {typeof attraction?.category === "string" && attraction.category.trim() ? <p className={styles.category}>{attraction.category.trim()}</p> : null}
                    <p>{description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {safeExperiences.length > 0 && (
        <section data-cms-section="experiences" className={styles.section}>
          <p className={styles.kicker}>Local culture</p>
          <h2>Things to Experience</h2>
          <div data-cms-repeatable="experiences" className={`${styles.cardGrid} ${safeExperiences.length === 1 ? styles.singleCardGrid : ""}`}>
            {safeExperiences.map((experience, index) => {
              const name = typeof experience?.name === "string" && experience.name.trim() ? experience.name.trim() : "Local experience";
              const description = typeof experience?.description === "string" && experience.description.trim() ? experience.description.trim() : "Details available on request from your local travel companion.";
              const image = isValidImageSrc(experience?.image) ? experience.image.trim() : null;
              return (
                <article className={styles.card} key={experienceKeys[index]}>
                  {image ? (
                    <div className={styles.cardImage}><img src={image} alt={name} loading="lazy" /></div>
                  ) : (
                    <div className={styles.cardImagePlaceholder} aria-label={`${name} image unavailable`} />
                  )}
                  <div className={styles.cardBody}>
                    <h3>{name}</h3>
                    {typeof experience?.category === "string" && experience.category.trim() ? <p className={styles.category}>{experience.category.trim()}</p> : null}
                    <p>{description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {safeGallery.length > 0 ? (
        <section data-cms-section="gallery" className={styles.section}>
          <p className={styles.kicker}>Photo gallery</p>
          <h2>See {destinationName}</h2>
          <div data-cms-repeatable="gallery" className={styles.galleryGrid}>
            {safeGallery.map((photo, index) => (
              <figure key={galleryKeys[index]}>
                <img src={photo.src.trim()} alt={typeof photo.alt === "string" && photo.alt.trim() ? photo.alt.trim() : `${destinationName} travel photograph`} loading="lazy" />
                {typeof photo.caption === "string" && photo.caption.trim() ? <figcaption>{photo.caption.trim()}</figcaption> : null}
              </figure>
            ))}
          </div>
        </section>
      ) : (
        <section data-cms-section="gallery" className={styles.section}>
          <p className={styles.kicker}>Photo gallery</p>
          <h2>See {destinationName}</h2>
          <p className={styles.galleryFallback}>Travel photographs for {destinationName} are being updated. Ask your travel companion for current destination photos.</p>
        </section>
      )}

      <section data-cms-section="itinerary" className={styles.section}>
        <p className={styles.kicker}>Before you travel</p>
        <h2>{destinationName} Travel Planning Guide</h2>
        <div className={styles.planGrid}>
          <article><h3>Best Time to Visit</h3><p>{typeof safePlanning.bestTime === "string" && safePlanning.bestTime.trim() ? safePlanning.bestTime.trim() : "Confirm the suitable season with a local travel planner based on weather, festivals and route conditions."}</p></article>
          <article><h3>Suggested Duration</h3><p>{typeof safePlanning.duration === "string" && safePlanning.duration.trim() ? safePlanning.duration.trim() : duration}</p></article>
          <article><h3>How to Reach</h3><p>{typeof safePlanning.howToReach === "string" && safePlanning.howToReach.trim() ? safePlanning.howToReach.trim() : "Use the nearest airport or rail connection and confirm road and seasonal access before departure."}</p></article>
          <article><h3>Local Transportation</h3><p>{typeof safePlanning.transport === "string" && safePlanning.transport.trim() ? safePlanning.transport.trim() : "Use licensed local transport or a pre-arranged commercial vehicle. Confirm fares and permits before travel."}</p></article>
        </div>
        {safeItinerary.length > 0 && (
          <div className={styles.itinerary}>
            <h3>Suggested Itinerary</h3>
            <ol data-cms-repeatable="itinerary">{safeItinerary.map((line, index) => <li key={itineraryKeys[index]}>{line.trim()}</li>)}</ol>
          </div>
        )}
      </section>

      {safeFaqs.length > 0 && (
        <section data-cms-section="faq" className={styles.section}>
          <p className={styles.kicker}>Frequently asked questions</p>
          <h2>Planning {destinationName}</h2>
          <div data-cms-repeatable="faq" className={styles.planGrid}>
            {safeFaqs.map((faq, index) => (
              <details key={`faq-${index}-${faq.question.slice(0, 36)}`} className={styles.faqItem}>
                <summary>{faq.question.trim()}</summary>
                <p>{faq.answer.trim()}</p>
              </details>
            ))}
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: safeFaqs.map((faq) => ({
              "@type": "Question",
              name: faq.question.trim(),
              acceptedAnswer: { "@type": "Answer", text: faq.answer.trim() },
            })),
          }) }} />
        </section>
      )}

      {safeValidNearby.length > 0 && (
        <section data-cms-section="related-destinations" className={styles.section}>
          <p className={styles.kicker}>Continue your journey</p>
          <h2>Explore Nearby Destinations</h2>
          <div data-cms-repeatable="related-destinations" className={`${styles.nearbyGrid} ${safeValidNearby.length === 1 ? styles.singleNearbyGrid : ""}`}>
            {safeValidNearby.map((candidate, index) => {
              const country = typeof candidate.country === "string" ? candidate.country.trim().toLowerCase() : "";
              const slug = normalizeSlug(candidate.slug);
              const name = typeof candidate.name === "string" && candidate.name.trim() ? candidate.name.trim() : "Nearby destination";
              const nearbyState = typeof candidate.stateOrProvince === "string" && candidate.stateOrProvince.trim() ? candidate.stateOrProvince.trim() : "Region";
              const nearbyCountry = typeof candidate.countryName === "string" && candidate.countryName.trim() ? candidate.countryName.trim() : (country === "india" ? "India" : "Nepal");
              const fallbackBySlug = {
                "deva-ka-smruti": "/images/wiki/destinations/vaishali.jpg",
                tamdil: "/images/wiki/destinations/mawlai.jpg",
                "tinjure-milke": "/images/wiki/destinations/kathmandu-koshi.jpg",
                sinja: "/images/wiki/destinations/dolpo.jpg",
              };
              const image = isValidImageSrc(candidate?.image)
                ? candidate.image.trim()
                : (isValidImageSrc(fallbackBySlug[slug]) ? fallbackBySlug[slug] : (slug ? `/images/wiki/destinations/${slug}.jpg` : null));
              return (
                <Link key={validNearbyKeys[index]} href={`/destinations/${country}/${slug}`} className={styles.nearbyCard}>
                  {image ? <img src={image} alt={`${name}, ${nearbyState}`} loading="lazy" /> : <div className={styles.nearbyImagePlaceholder} aria-label={`${name} image unavailable`} />}
                  <div><h3>{name}</h3><p>{nearbyState} · {nearbyCountry}</p></div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section data-cms-section="cta" className={styles.cta}>
        <p>Personal Local Travel Companion</p>
        <h2>Explore {destinationName} with Your Local Travel Companion</h2>
        <div className={styles.actions}>
          <a href={safeWhatsappUrl} target="_blank" rel="noopener noreferrer" className={`${styles.btn} ${styles.btnPrimary}`}>Plan This Trip</a>
          <Link href="/travel-home#travel-home-form" className={`${styles.btn} ${styles.btnSecondary}`}>Send Trip Enquiry</Link>
        </div>
      </section>
    </main>
  );
}
