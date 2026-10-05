import { RowShareMenu } from "../components/RowShareMenu";

const SITE_URL = "https://aheadterra.com";
const PAGE_URL = `${SITE_URL}/himanshu-fiverr-seller-astrologer`;
const FIVERR_PROFILE_URL = "https://www.fiverr.com/himanshutiwari/";
const FIVERR_PROFILE_IMAGE =
  "https://fiverr-res.cloudinary.com/image/upload/f_auto,q_auto,t_profile_original/v1/attachments/profile/photo/5684157d84c97938c04b6250f4735e8e-1769961586663/e9377a1a-4848-49c2-916c-a2c9ecb7e602.jpg";

const astrologyGigs = [
  {
    category: "Astrology",
    title: "I will answer any question using Vedic astrology ie Jyotisha",
    image: "https://fiverr-res.cloudinary.com/video/upload/t_gig_cards_web/ww1i4q5sgt0v4ctspdjk.png",
    href: "https://www.fiverr.com/himanshutiwari/predict-your-future-using-vedic-astrology-jyotish",
    rating: "4.4",
    reviewCount: 131,
  },
  {
    category: "Horoscope Forecasting",
    title: "I will give you future prediction using Indian astrology",
    image: "https://fiverr-res.cloudinary.com/video/upload/so_5.068772,t_gig_cards_web/zkklmuejpvrntpiqktnd.png",
    href: "https://www.fiverr.com/himanshutiwari/predict-and-forecast-information-about-your-spouse",
    rating: "5.0",
    reviewCount: 61,
  },
  {
    category: "Readings & Channeling",
    title: "I will accurately predict when you will get married",
    image: "https://fiverr-res.cloudinary.com/video/upload/t_gig_cards_web/uuneq6pawmc8cvhuagyn.png",
    href: "https://www.fiverr.com/himanshutiwari/predict-relationship-that-is-far-more-precious-than-jewels",
    rating: "5.0",
    reviewCount: 10,
  },
  {
    category: "Natal Chart",
    title: "I will answer your questions using horary astrology",
    image: "https://fiverr-res.cloudinary.com/video/upload/t_gig_cards_web/od9gokzo1djr6s1fdvqt.png",
    href: "https://www.fiverr.com/himanshutiwari/answer-one-question-using-horary-astrology",
    rating: "5.0",
    reviewCount: 10,
  },
  {
    category: "Readings & Channeling",
    title: "I will predict next 12 months for you personally",
    image: "https://fiverr-res.cloudinary.com/video/upload/t_gig_cards_web/nm0cjkcglg20qx2znhvf.png",
    href: "https://www.fiverr.com/himanshutiwari/predict-2016-for-you-personally",
    rating: "4.4",
    reviewCount: 9,
  },
  {
    category: "Numerology",
    title: "I will give you a numerology forecast for next 12 months",
    image: "https://fiverr-res.cloudinary.com/video/upload/so_3.976294,t_gig_cards_web/swmkv0eandjp3ulksyr8.png",
    href: "https://www.fiverr.com/himanshutiwari/give-you-a-numerology-forecast-next-30-by-12-day",
    rating: "5.0",
    reviewCount: 8,
  },
  {
    category: "Readings & Channeling",
    title: "I will describe your future husband or wife",
    image: "https://fiverr-res.cloudinary.com/video/upload/so_2.147695,t_gig_cards_web/yqwxw2evcslvpfdpqwil.png",
    href: "https://www.fiverr.com/himanshutiwari/describe-your-future-husband-or-wife",
    rating: "5.0",
    reviewCount: 6,
  },
  {
    category: "Readings & Channeling",
    title: "I will predict timing of your love, relationships, and marriage",
    image: "https://fiverr-res.cloudinary.com/video/upload/t_gig_cards_web/msnevmivwrnce9gctujz.png",
    href: "https://www.fiverr.com/himanshutiwari/predict-timing-of-your-love-relationships-and-marriage",
    rating: "5.0",
    reviewCount: 5,
  },
  {
    category: "Readings & Channeling",
    title: "I will do a Jyotisha reading for you",
    image: "https://fiverr-res.cloudinary.com/video/upload/t_gig_cards_web/ifmqit1rmr0zraueblmx.png",
    href: "https://www.fiverr.com/himanshutiwari/do-a-jyotisha-reading-for-you",
    rating: "5.0",
    reviewCount: 5,
  },
  {
    category: "Readings & Channeling",
    title: "I will do an accurate psychic reading",
    image: "https://fiverr-res.cloudinary.com/video/upload/t_gig_cards_web/edgca74xrciwg94ur5sq.png",
    href: "https://www.fiverr.com/himanshutiwari/do-an-accurate-psychic-reading-in-just-10-hours",
    rating: "5.0",
    reviewCount: 5,
  },
  {
    category: "Readings & Channeling",
    title: "I will predict about your new or current job or business",
    image: "https://fiverr-res.cloudinary.com/video/upload/so_11.954418,t_gig_cards_web/cidjqtxgvadk4k75fdo1.png",
    href: "https://www.fiverr.com/himanshutiwari/predict-about-your-new-or-current-job-or-business",
    rating: "5.0",
    reviewCount: 4,
  },
  {
    category: "Astrology Reading",
    title: "I will give Vedic astrology numerology psychic readings",
    image: "https://fiverr-res.cloudinary.com/video/upload/t_gig_cards_web/llizb6r9ipp0amwkrfup.png",
    href: "https://www.fiverr.com/himanshutiwari/give-vedic-astrology-numerology-psychic-readings-remedies",
    rating: "5.0",
    reviewCount: 2,
  },
  {
    category: "Readings & Channeling",
    title: "I will read your complete past life and how it affects you today",
    image: "https://fiverr-res.cloudinary.com/video/upload/t_gig_cards_web/zi7fvhlo8md2ngdde9f5.png",
    href: "https://www.fiverr.com/himanshutiwari/read-one-past-life-and-how-it-affects-you-today-and-heal-it",
    rating: "5.0",
    reviewCount: 2,
  },
  {
    category: "Full Stack Web Applications",
    title: "I will do web development as a full stack, front end, and backend developer",
    image: "https://fiverr-res.cloudinary.com/t_main1,q_auto,f_auto/gigs/303853341/original/b05abde4fc97ea0a680cc6367597f06280f0d28c.png",
    href: "https://www.fiverr.com/himanshutiwari/write-any-script-in-html-css-javascript-jquery-php",
  },
  {
    category: "Readings & Channeling",
    title: "I will describe your future partner with details",
    image: "https://fiverr-res.cloudinary.com/t_main1,q_auto,f_auto/gigs/304778292/original/d8b91f0875c67443d760643023253f5ffb46a35d.jpg",
    href: "https://www.fiverr.com/himanshutiwari/describe-your-future-partner-with-details",
  },
  {
    category: "Readings & Channeling",
    title: "I will answer your relationship questions",
    image: "https://fiverr-res.cloudinary.com/t_main1,q_auto,f_auto/gigs/305836098/original/3c2b1901c8058a71f27ac762e0f138aac0c69c7b.jpg",
    href: "https://www.fiverr.com/himanshutiwari/answer-your-relationship-questions",
  },
  {
    category: "Readings & Channeling",
    title: "I will predict when you will start a new relationship",
    image: "https://fiverr-res.cloudinary.com/t_main1,q_auto,f_auto/gigs/305839511/original/f34ba0ab7fb28f33d75319a388e35939a98c1229.jpg",
    href: "https://www.fiverr.com/himanshutiwari/predict-about-your-next-relationship",
  },
  {
    category: "Horoscope Forecasting",
    title: "I will predict about your romance or career using Indian astrology",
    image: "https://fiverr-res.cloudinary.com/t_main1,q_auto,f_auto/gigs/306186045/original/bc8b88ee456978aa076dbceae4466d8e0b7529a3.jpg",
    href: "https://www.fiverr.com/himanshutiwari/predict-about-your-romance-or-career-using-indian-astrology",
  },
  {
    category: "Readings & Channeling",
    title: "I will offer insightful and personalized tarot card readings",
    image: "https://fiverr-res.cloudinary.com/t_main1,q_auto,f_auto/gigs/363204010/original/b1e041aea05e4dbd4cad95297bdce81126b7db94.jpg",
    href: "https://www.fiverr.com/himanshutiwari/offering-insightful-and-personalized-tarot-card-readings",
  },
];

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    absolute: "Himanshu Tiwari Fiverr Profile: 19 Astrology, Tarot & Web Gigs",
  },
  description:
    "Explore all 19 current Fiverr gigs from Himanshu Tiwari: Vedic astrology, marriage and relationship readings, horoscope forecasting, numerology, psychic readings, tarot, and full-stack web development.",
  keywords: [
    "Himanshu Fiverr astrologer",
    "Himanshu Tiwari Fiverr seller",
    "Fiverr Vedic astrologer",
    "Fiverr astrology reading",
    "Jyotish astrology Fiverr",
    "Vedic astrology reading online",
    "horoscope forecasting Fiverr",
    "relationship astrology reading",
    "horary astrology one question",
    "Indian astrologer on Fiverr",
    "Fiverr numerology forecast",
    "Fiverr tarot card reading",
    "Fiverr psychic reading",
    "Fiverr marriage prediction",
    "Fiverr career astrology",
    "Fiverr business astrology",
    "Fiverr relationship questions",
    "Himanshu Tiwari full stack developer Fiverr",
  ],
  authors: [{ name: "Himanshu Tiwari", url: FIVERR_PROFILE_URL }],
  creator: "Himanshu Tiwari",
  publisher: "AheadTerra",
  category: "Astrology Services",
  alternates: {
    canonical: "/himanshu-fiverr-seller-astrologer",
  },
  openGraph: {
    title: "Himanshu Tiwari Fiverr Profile: 19 Astrology, Tarot & Web Gigs",
    description:
      "Browse all 19 Fiverr gigs from Himanshu Tiwari, covering Jyotisha, relationship and marriage readings, numerology, tarot, psychic readings, and web development.",
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "profile",
    locale: "en_IN",
    images: [
      {
        url: FIVERR_PROFILE_IMAGE,
        secureUrl: FIVERR_PROFILE_IMAGE,
        type: "image/jpeg",
        width: 800,
        height: 800,
        alt: "Himanshu Tiwari Fiverr astrologer profile photo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Himanshu Tiwari Fiverr Profile: 19 Astrology, Tarot & Web Gigs",
    description:
      "Explore all 19 Fiverr services from Himanshu Tiwari: astrology, horoscopes, relationships, numerology, tarot, psychic readings, and web development.",
    images: [FIVERR_PROFILE_IMAGE],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function HimanshuFiverrAstrologerPage() {
  const gigListJsonLd = {
    "@type": "ItemList",
    name: "Himanshu Tiwari Fiverr services",
    numberOfItems: astrologyGigs.length,
    itemListElement: astrologyGigs.map((gig, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Service",
        name: gig.title,
        category: gig.category,
        provider: { "@id": `${PAGE_URL}#person` },
        image: gig.image,
        url: gig.href,
        ...(gig.rating
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: gig.rating,
                reviewCount: gig.reviewCount,
                bestRating: "5",
                worstRating: "1",
              },
            }
          : {}),
      },
    })),
  };
  const profileJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${PAGE_URL}#profile`,
        url: PAGE_URL,
        name: "Himanshu Fiverr Seller Astrologer",
        description: metadata.description,
        mainEntity: { "@id": `${PAGE_URL}#person` },
        primaryImageOfPage: FIVERR_PROFILE_IMAGE,
        dateModified: "2026-10-05",
        hasPart: { "@id": `${PAGE_URL}#fiverr-services` },
      },
      {
        "@type": "Person",
        "@id": `${PAGE_URL}#person`,
        name: "Himanshu Tiwari",
        alternateName: "Himanshu Tiwari Fiverr Astrologer",
        image: FIVERR_PROFILE_IMAGE,
        jobTitle: "Astrologer and Fiverr Seller",
        description:
          "Fiverr astrology seller from India offering Vedic astrology readings, horoscope forecasting, relationship readings, and horary question services. His Fiverr profile states experience reading more than 5,000 charts.",
        address: {
          "@type": "PostalAddress",
          addressCountry: "IN",
        },
        knowsLanguage: "English",
        knowsAbout: [
          "Vedic astrology",
          "Jyotisha",
          "Horoscope forecasting",
          "Relationship astrology",
          "Horary astrology",
        ],
        sameAs: [FIVERR_PROFILE_URL],
        worksFor: {
          "@type": "Organization",
          name: "Fiverr",
          url: "https://www.fiverr.com/",
        },
      },
      {
        ...gigListJsonLd,
        "@id": `${PAGE_URL}#fiverr-services`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd) }}
      />
      <main className="at-landing-shell himanshu-fiverr-page">
        <section className="at-landing-banner himanshu-fiverr-hero" style={{ position: "relative" }}>
          <RowShareMenu
            url={PAGE_URL}
            title="Himanshu Tiwari Fiverr Profile: 19 Astrology, Tarot & Web Gigs"
            description="Explore Himanshu Tiwari's Fiverr services in astrology, tarot, numerology, psychic readings, and web development."
            image={FIVERR_PROFILE_IMAGE}
          />
          <p className="at-landing-banner-kicker">Fiverr Seller · 19 Services</p>
          <h1 className="at-landing-banner-title">Himanshu Tiwari — Fiverr Astrologer & Seller</h1>
          <p className="at-landing-banner-text">
            “There is no key to the Universe, Good news: it has been left Unlocked”
          </p>
          <div className="at-landing-banner-actions">
            <a className="at-cta-btn at-cta-primary" href={FIVERR_PROFILE_URL} target="_blank" rel="noopener noreferrer">
              Visit Himanshu’s Fiverr Profile
            </a>
            <a className="at-cta-btn at-cta-whatsapp" href="https://wa.me/919336254564?text=Hi%2C%20I%27m%20contacting%20you%20about%20your%20Fiverr%20astrology%20services." target="_blank" rel="noopener noreferrer">
              WhatsApp a question
            </a>
          </div>
        </section>

        <section className="himanshu-fiverr-profile" aria-labelledby="himanshu-fiverr-about">
          <div className="himanshu-fiverr-photo-wrap">
            <img
              className="himanshu-fiverr-photo"
              src={FIVERR_PROFILE_IMAGE}
              alt="Himanshu Tiwari, Fiverr astrology seller"
              width="320"
              height="320"
              fetchPriority="high"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="himanshu-fiverr-profile-copy">
            <p className="himanshu-fiverr-kicker">Astrology services on Fiverr</p>
            <h2 id="himanshu-fiverr-about">About Himanshu</h2>
            <p>
              Himanshu is an astrologer from India who offers readings based on Vedic astrology (Jyotisha). His Fiverr profile says he has experience reading more than 5,000 charts and provides guidance on relationships, career, business, and marriage.
            </p>
            <p>
              For a reading, the profile asks clients to provide their birth date, birthplace, and approximate birth time. Check the Fiverr listing for current requirements, availability, delivery details, and pricing.
            </p>
            <div className="himanshu-fiverr-facts" aria-label="Fiverr profile details">
              <span>Level 2 seller</span>
              <span>4.6 profile rating · 288 reviews</span>
              <span>India · English</span>
              <span>19 profile services</span>
            </div>
            <p className="himanshu-fiverr-snapshot-note">
              Fiverr profile snapshot checked October 5, 2026. Ratings, reviews, seller level, services, and availability can change; see Fiverr for current details.
            </p>
          </div>
        </section>

        <section className="himanshu-fiverr-gigs" aria-labelledby="himanshu-fiverr-gigs-title">
          <div className="himanshu-fiverr-section-heading">
            <p className="himanshu-fiverr-kicker">All 19 Fiverr listings</p>
            <h2 id="himanshu-fiverr-gigs-title">Astrology, Tarot & Other Fiverr Services</h2>
            <p>Browse the complete service list shown on Himanshu’s Fiverr profile. Open any card on Fiverr to check its current details, availability, and pricing.</p>
          </div>
          <div className="himanshu-fiverr-gig-grid">
            {astrologyGigs.map((gig) => (
              <article className="himanshu-fiverr-gig-card" key={gig.href}>
                <a href={gig.href} target="_blank" rel="noopener noreferrer" className="himanshu-fiverr-gig-image-link">
                  <img src={gig.image} alt={`${gig.title} by Himanshu Tiwari on Fiverr`} width="680" height="380" loading="lazy" referrerPolicy="no-referrer" />
                </a>
                <div className="himanshu-fiverr-gig-copy">
                  <p className="himanshu-fiverr-gig-category">{gig.category}</p>
                  <h3>{gig.title}</h3>
                  {gig.rating ? (
                    <p className="himanshu-fiverr-gig-rating" aria-label={`${gig.rating} out of 5 from ${gig.reviewCount} reviews`}>
                      <span aria-hidden="true">★</span> {gig.rating} <span className="himanshu-fiverr-review-count">({gig.reviewCount} reviews)</span>
                    </p>
                  ) : null}
                  <a href={gig.href} target="_blank" rel="noopener noreferrer" className="himanshu-fiverr-gig-link">
                    View Fiverr service <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="himanshu-fiverr-bottom-cta">
          <div>
            <p className="himanshu-fiverr-kicker">Explore all current services</p>
            <h2>Explore all 19 Fiverr services</h2>
            <p>Review current requirements, pricing, and availability directly on Fiverr.</p>
          </div>
          <a className="at-cta-btn at-cta-primary" href={FIVERR_PROFILE_URL} target="_blank" rel="noopener noreferrer">
            Open Fiverr Profile
          </a>
        </section>
      </main>
    </>
  );
}
