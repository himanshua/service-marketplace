const SITE_URL = "https://aheadterra.com";
const PAGE_URL = `${SITE_URL}/himanshu-fiverr-seller-astrologer`;
const FIVERR_PROFILE_URL = "https://www.fiverr.com/himanshutiwari/";
const FIVERR_PROFILE_IMAGE =
  "https://fiverr-res.cloudinary.com/image/upload/f_auto,q_auto,t_profile_original/v1/attachments/profile/photo/5684157d84c97938c04b6250f4735e8e-1769961586663/e9377a1a-4848-49c2-916c-a2c9ecb7e602.jpg";

const astrologyGigs = [
  {
    title: "Vedic Astrology (Jyotish) Reading",
    description: "Personalized guidance using Vedic astrology for your questions and life situation.",
    image: "/images/fiverr-gigs/gig1.jpg",
    href: "https://www.fiverr.com/himanshutiwari/predict-your-future-using-vedic-astrology-jyotish",
  },
  {
    title: "Relationship Astrology",
    description: "Explore relationship questions and compatibility through an astrology-focused reading.",
    image: "/images/fiverr-gigs/gig2.jpg",
    href: "https://www.fiverr.com/himanshutiwari/predict-relationship-that-is-far-more-precious-than-jewels",
  },
  {
    title: "Horary Astrology: One Question",
    description: "A focused astrology service for one specific question.",
    image: "/images/fiverr-gigs/gig3.jpg",
    href: "https://www.fiverr.com/himanshutiwari/answer-one-question-using-horary-astrology",
  },
  {
    title: "Personal Horoscope Forecast",
    description: "A personalized future forecast using Indian astrology.",
    image: "/images/fiverr-gigs/gig4.jpg",
    href: "https://www.fiverr.com/himanshutiwari/predict-2016-for-you-personally",
  },
];

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    absolute: "Himanshu Fiverr Seller Astrologer | Vedic Astrology Readings",
  },
  description:
    "Meet Himanshu Tiwari, a Level 2 Fiverr astrology seller from India. Explore Vedic astrology, horoscope forecasting, relationship readings, and a focused horary question service on Fiverr.",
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
  ],
  authors: [{ name: "Himanshu Tiwari", url: FIVERR_PROFILE_URL }],
  creator: "Himanshu Tiwari",
  publisher: "AheadTerra",
  category: "Astrology Services",
  alternates: {
    canonical: "/himanshu-fiverr-seller-astrologer",
  },
  openGraph: {
    title: "Himanshu Fiverr Seller Astrologer | Vedic Astrology Readings",
    description:
      "Explore Himanshu Tiwari’s Fiverr astrology services: Vedic astrology, horoscope forecasts, relationship readings, and horary questions.",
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
    title: "Himanshu Fiverr Seller Astrologer | Vedic Astrology Readings",
    description:
      "Meet Himanshu Tiwari on Fiverr and explore Vedic astrology, horoscope forecasting, relationship, and horary services.",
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
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd) }}
      />
      <main className="at-landing-shell himanshu-fiverr-page">
        <section className="at-landing-banner himanshu-fiverr-hero">
          <p className="at-landing-banner-kicker">Fiverr Astrology Seller</p>
          <h1 className="at-landing-banner-title">Himanshu Tiwari — Fiverr Seller Astrologer</h1>
          <p className="at-landing-banner-text">
            “There is no key to the Universe, Good news: it has been left Unlocked”
          </p>
          <div className="at-landing-banner-actions">
            <a className="at-cta-btn at-cta-primary" href={FIVERR_PROFILE_URL} target="_blank" rel="noopener noreferrer">
              Visit Himanshu’s Fiverr Profile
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
              <span>Astrology · Horoscope forecasting</span>
            </div>
            <p className="himanshu-fiverr-snapshot-note">
              Fiverr profile snapshot checked October 5, 2026. Ratings, reviews, seller level, services, and availability can change; see Fiverr for current details.
            </p>
          </div>
        </section>

        <section className="himanshu-fiverr-gigs" aria-labelledby="himanshu-fiverr-gigs-title">
          <div className="himanshu-fiverr-section-heading">
            <p className="himanshu-fiverr-kicker">Choose a service</p>
            <h2 id="himanshu-fiverr-gigs-title">Astrology services on Fiverr</h2>
            <p>Open a listing on Fiverr to view the current service information and place an order.</p>
          </div>
          <div className="himanshu-fiverr-gig-grid">
            {astrologyGigs.map((gig) => (
              <article className="himanshu-fiverr-gig-card" key={gig.href}>
                <a href={gig.href} target="_blank" rel="noopener noreferrer" className="himanshu-fiverr-gig-image-link">
                  <img src={gig.image} alt={`${gig.title} by Himanshu Tiwari on Fiverr`} width="680" height="380" loading="lazy" />
                </a>
                <div className="himanshu-fiverr-gig-copy">
                  <h3>{gig.title}</h3>
                  <p>{gig.description}</p>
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
            <h2>Visit Himanshu’s Fiverr profile</h2>
            <p>Review the current gigs, requirements, pricing, and availability directly on Fiverr.</p>
          </div>
          <a className="at-cta-btn at-cta-primary" href={FIVERR_PROFILE_URL} target="_blank" rel="noopener noreferrer">
            Open Fiverr Profile
          </a>
        </section>
      </main>
    </>
  );
}
