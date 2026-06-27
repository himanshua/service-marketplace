import Image from "next/image";

const PAGE_PATH = "/personalized-success-report";
const PAGE_URL = "https://aheadterra.com/personalized-success-report";
const PAGE_TITLE = "Personalized Success Report | AheadTerra";
const PAGE_DESCRIPTION =
  "Premium personalized success report combining Vedic Astrology, Tarot Reading, and Numerology with fast delivery after payment.";
const HERO_IMAGE = "/images/landingjune.png";
const ENCODED_PAGE_URL = encodeURIComponent(PAGE_URL);
const ENCODED_PAGE_TITLE = encodeURIComponent(PAGE_TITLE);
const WHATSAPP_NUMBER = "919336254564";
const WHATSAPP_GREETING_TEXT = 'Say "Hello" or send proof.';
const WHATSAPP_START_LINK = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_GREETING_TEXT)}`;

const shareTargets = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    icon: "🟢",
    href: `https://wa.me/?text=${ENCODED_PAGE_TITLE}%20${ENCODED_PAGE_URL}`,
  },
  {
    id: "telegram",
    label: "Telegram",
    icon: "✈️",
    href: `https://t.me/share/url?url=${ENCODED_PAGE_URL}&text=${ENCODED_PAGE_TITLE}`,
  },
  {
    id: "x",
    label: "X",
    icon: "✖️",
    href: `https://twitter.com/intent/tweet?url=${ENCODED_PAGE_URL}&text=${ENCODED_PAGE_TITLE}`,
  },
  {
    id: "facebook",
    label: "Facebook",
    icon: "📘",
    href: `https://www.facebook.com/sharer/sharer.php?u=${ENCODED_PAGE_URL}`,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    icon: "💼",
    href: `https://www.linkedin.com/sharing/share-offsite/?url=${ENCODED_PAGE_URL}`,
  },
  {
    id: "email",
    label: "Email",
    icon: "✉️",
    href: `mailto:?subject=${ENCODED_PAGE_TITLE}&body=${ENCODED_PAGE_URL}`,
  },
];

const paymentCards = [
  {
    id: "international-payment",
    badge: "🌐 International Payment",
    title: "Pay with PayPal ($21 USD)",
    href: "https://paypal.me/himanshutiwari",
    helperText: "Secure global payment for clients outside India.",
    cta: "Pay with PayPal ($21 USD)",
  },
  {
    id: "india-payment",
    badge: "🇮🇳 India Payment",
    title: "Pay with Razorpay (₹1800 INR)",
    href: "https://razorpay.me/@terraenterprises",
    helperText: "Fast domestic checkout for India-based clients.",
    cta: "Pay with Razorpay (₹1800 INR)",
  },
  {
    id: "whatsapp",
    badge: "💬 WhatsApp",
    title: 'Say "Hello" or send proof.',
    href: WHATSAPP_START_LINK,
    helperText: 'Say "Hello" or send proof. to start the process instantly.',
    cta: "Say Hello or send proof",
  },
  {
    id: "website",
    badge: "🌐 Website",
    title: "Visit Aheadterra",
    href: "https://aheadterra.com",
    helperText: "Explore services, updates, and astrology resources.",
    cta: "Visit Aheadterra",
  },
];

export const metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: PAGE_PATH,
  },
  keywords: [
    "Personalized Success Report",
    "Vedic Astrology",
    "Tarot Reading",
    "Numerology",
    "AheadTerra",
    "Himanshu Tiwari",
    "astrology consultation",
    "personalized astrology report",
    "online astrology consultation",
    "career astrology reading",
    "relationship astrology reading",
    "success report by date of birth",
    "paid astrology report",
    "vedic numerology report",
    "tarot and numerology report",
    "fast astrology report delivery",
    "india astrology payment",
    "international astrology payment",
    "best astrologer online",
    "personalized future prediction",
    "yearly success report",
    "annual success report",
    "yearly astrology report",
    "yearly numerology report",
    "yearly horoscope success report",
    "2026 yearly success prediction",
  ],
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_PATH,
    type: "website",
    images: [
      {
        url: HERO_IMAGE,
        width: 1200,
        height: 630,
        alt: "Personalized Success Report",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [HERO_IMAGE],
  },
};

export default function PersonalizedSuccessReportPage() {
  return (
    <main className="success-report-page">
      <section className="aurora aurora-top" aria-hidden="true" />
      <section className="aurora aurora-bottom" aria-hidden="true" />

      <div className="content-shell">
        <header className="hero glass-card">
          <div className="hero-copy">
            <p className="eyebrow">Premium Astrology Guidance</p>
            <h1>✨ Personalized Success Report ✨</h1>
            <p className="lead">
              Receive your personalized report prepared using Vedic Astrology,
              Tarot Reading, and Numerology. Delivered within hours after
              payment.
            </p>
            <ul className="feature-list" aria-label="Included methods">
              <li>• Vedic Astrology</li>
              <li>• Tarot Reading</li>
              <li>• Numerology</li>
            </ul>
          </div>

          <div className="hero-image-wrap">
            <div className="hero-image-frame">
              <Image
                src={HERO_IMAGE}
                alt="Personalized Success Report Hero"
                width={960}
                height={960}
                priority
                sizes="(max-width: 768px) 88vw, 38vw"
                className="hero-image"
              />
              <a
                href="https://paypal.me/himanshutiwari"
                target="_blank"
                rel="noreferrer"
                aria-label="Open PayPal payment link"
                className="hero-hotspot hero-hotspot-paypal"
              />
              <a
                href="https://razorpay.me/@terraenterprises"
                target="_blank"
                rel="noreferrer"
                aria-label="Open Razorpay payment link"
                className="hero-hotspot hero-hotspot-razorpay"
              />
              <a
                href={WHATSAPP_START_LINK}
                target="_blank"
                rel="noreferrer"
                aria-label="Open WhatsApp to send hello or screenshot"
                className="hero-hotspot hero-hotspot-whatsapp"
              />
              <span className="hero-strip-replacement" aria-hidden="true">
                Say "Hello" or send proof.
              </span>
              <a
                href="https://aheadterra.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="Open Aheadterra website link"
                className="hero-hotspot hero-hotspot-website"
              />
              <span className="hero-mobile-hint" aria-hidden="true">
                Tap the highlighted areas to open payment or WhatsApp links.
              </span>
            </div>
          </div>
        </header>

        <section className="cards-section" aria-labelledby="payment-options-title">
          <h2 id="payment-options-title">Choose Your Payment or Contact Option</h2>
          <div className="cards-grid">
            {paymentCards.map((card) => (
              <a
                key={card.id}
                href={card.href}
                target="_blank"
                rel="noopener noreferrer"
                className="payment-card glass-card"
                aria-label={card.title}
              >
                <p className="card-badge">{card.badge}</p>
                <h3>{card.title}</h3>
                <p className="card-text">{card.helperText}</p>
                <span className="cta">{card.cta}</span>
              </a>
            ))}
          </div>
        </section>

        <section className="share-section glass-card" aria-labelledby="share-page-title">
          <h2 id="share-page-title">Share This Page</h2>
          <p className="share-copy">Send this report page to friends and family in one tap.</p>
          <div className="share-grid">
            {shareTargets.map((target) => (
              <a
                key={target.id}
                href={target.href}
                target="_blank"
                rel="noopener noreferrer"
                className="share-link"
                aria-label={`Share on ${target.label}`}
              >
                <span aria-hidden="true">{target.icon}</span>
                <span>{target.label}</span>
              </a>
            ))}
          </div>
        </section>

        <footer className="page-footer">Himanshu Tiwari</footer>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Service",
            name: "Personalized Success Report",
            provider: {
              "@type": "Person",
              name: "Himanshu Tiwari",
            },
            serviceType: "Astrology and Numerology Report",
            areaServed: "Worldwide",
            offers: [
              {
                "@type": "Offer",
                price: "21",
                priceCurrency: "USD",
                url: "https://paypal.me/himanshutiwari",
              },
              {
                "@type": "Offer",
                price: "1800",
                priceCurrency: "INR",
                url: "https://razorpay.me/@terraenterprises",
              },
            ],
          }),
        }}
      />

      <style>{`
        .success-report-page {
          --navy-950: #070b18;
          --navy-900: #0b142b;
          --navy-800: #10203f;
          --gold-500: #d6aa46;
          --gold-400: #efcf82;
          --gold-300: #ffe8b2;
          --text-main: #f2f4f9;
          --text-soft: #bcc6df;
          --glass-border: rgba(255, 232, 178, 0.22);

          position: relative;
          overflow: hidden;
          min-height: 100dvh;
          background:
            radial-gradient(circle at 14% 10%, rgba(214, 170, 70, 0.22), transparent 48%),
            radial-gradient(circle at 82% 0%, rgba(57, 96, 180, 0.26), transparent 45%),
            linear-gradient(180deg, var(--navy-950) 0%, var(--navy-900) 52%, #050914 100%);
          color: var(--text-main);
          padding: 1rem 0.9rem 2.6rem;
        }

        .aurora {
          position: absolute;
          pointer-events: none;
          filter: blur(36px);
          opacity: 0.35;
          border-radius: 999px;
        }

        .aurora-top {
          width: 210px;
          height: 210px;
          background: linear-gradient(120deg, rgba(239, 207, 130, 0.85), rgba(130, 178, 255, 0.2));
          top: -48px;
          right: -66px;
          animation: drift 10s ease-in-out infinite;
        }

        .aurora-bottom {
          width: 240px;
          height: 240px;
          background: linear-gradient(120deg, rgba(77, 137, 255, 0.35), rgba(255, 232, 178, 0.55));
          bottom: -80px;
          left: -70px;
          animation: drift 12s ease-in-out infinite reverse;
        }

        .content-shell {
          width: min(1120px, 100%);
          margin: 0 auto;
          position: relative;
          z-index: 1;
        }

        .glass-card {
          border: 1px solid var(--glass-border);
          background: linear-gradient(
            135deg,
            rgba(22, 35, 67, 0.76),
            rgba(15, 25, 46, 0.58)
          );
          backdrop-filter: blur(14px);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.08),
            0 24px 44px rgba(0, 0, 0, 0.34);
          border-radius: 22px;
        }

        .hero {
          display: grid;
          grid-template-columns: 1fr;
          gap: 1.25rem;
          padding: 1rem;
          animation: revealUp 0.7s ease-out both;
        }

        .hero-copy h1 {
          margin: 0;
          font-size: clamp(1.75rem, 7vw, 3rem);
          line-height: 1.14;
          letter-spacing: 0.01em;
          color: #fff8e2;
          text-shadow: 0 0 22px rgba(214, 170, 70, 0.24);
        }

        .eyebrow {
          margin: 0 0 0.8rem;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          font-size: 0.74rem;
          color: var(--gold-400);
          font-weight: 700;
        }

        .lead {
          margin: 0.9rem 0 0;
          color: var(--text-soft);
          line-height: 1.7;
          font-size: 1rem;
          max-width: 60ch;
        }

        .feature-list {
          margin: 1rem 0 0;
          padding: 0;
          list-style: none;
          display: grid;
          gap: 0.45rem;
          color: var(--gold-300);
          font-weight: 600;
        }

        .hero-image-wrap {
          position: relative;
          width: 100%;
          max-width: 100%;
          justify-self: center;
          margin-inline: auto;
          border-radius: 18px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.2);
          animation: revealUp 0.9s ease-out both;
        }

        .hero-image-frame {
          position: relative;
          width: 100%;
          height: 100%;
        }

        .hero-image {
          width: 100%;
          max-width: 100%;
          height: auto;
          object-fit: contain;
          object-position: center;
          display: block;
          margin-inline: auto;
          transform: none;
          transition: transform 0.7s ease;
        }

        .hero-hotspot {
          position: absolute;
          z-index: 2;
          display: block;
          border-radius: 14px;
          background: transparent;
          cursor: pointer;
          touch-action: manipulation;
        }

        .hero-hotspot:focus-visible {
          outline: 3px solid rgba(59, 130, 246, 0.95);
          outline-offset: 2px;
        }

        .hero-strip-replacement {
          position: absolute;
          left: 3.8%;
          top: 63.2%;
          width: 63.5%;
          height: 9.8%;
          z-index: 5;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.38rem;
          padding: 0 0.7rem;
          border-radius: 10px;
          border: 1.5px solid rgba(52, 130, 255, 0.55);
          background: linear-gradient(135deg, #0a2a5e 0%, #163880 50%, #0a2a5e 100%);
          color: #ffffff;
          font-size: clamp(9px, 1.2vw, 12.5px);
          font-weight: 700;
          text-align: center;
          line-height: 1.2;
          letter-spacing: 0.01em;
          pointer-events: none;
          box-shadow: 0 2px 8px rgba(0, 80, 200, 0.35);
        }

        .hero-mobile-hint {
          position: absolute;
          left: 12px;
          right: 12px;
          bottom: 12px;
          z-index: 3;
          display: none;
          padding: 8px 10px;
          border-radius: 999px;
          background: rgba(7, 11, 24, 0.82);
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          text-align: center;
          pointer-events: none;
          box-shadow: 0 10px 22px rgba(0, 0, 0, 0.24);
          backdrop-filter: blur(8px);
        }

        .hero-hotspot-paypal {
          left: 3.8%;
          top: 37.4%;
          width: 63.5%;
          height: 9.8%;
        }

        .hero-hotspot-razorpay {
          left: 3.8%;
          top: 54.7%;
          width: 63.5%;
          height: 9.8%;
        }

        .hero-hotspot-whatsapp {
          left: 3.8%;
          top: 64.7%;
          width: 67.0%;
          height: 7.1%;
        }

        .hero-hotspot-website {
          left: 3.6%;
          top: 86.8%;
          width: 72.0%;
          height: 8.5%;
          z-index: 4;
        }

        .cards-section {
          margin-top: 1.25rem;
          animation: revealUp 1.05s ease-out both;
        }

        .share-section {
          margin-top: 1.1rem;
          padding: 1rem;
          animation: revealUp 1.12s ease-out both;
        }

        .share-section h2 {
          margin: 0;
          font-size: clamp(1.05rem, 4.5vw, 1.4rem);
          color: #fdf3d3;
        }

        .share-copy {
          margin: 0.45rem 0 0;
          color: var(--text-soft);
          font-size: 0.95rem;
        }

        .share-grid {
          margin-top: 0.85rem;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.6rem;
        }

        .share-link {
          text-decoration: none;
          color: #fff6dc;
          min-height: 2.4rem;
          border-radius: 12px;
          border: 1px solid rgba(255, 232, 178, 0.5);
          background: linear-gradient(180deg, rgba(239, 207, 130, 0.22), rgba(77, 137, 255, 0.16));
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.42rem;
          font-weight: 700;
          font-size: 0.92rem;
          transition: transform 0.22s ease, border-color 0.22s ease;
        }

        .share-link:hover,
        .share-link:focus-visible {
          transform: translateY(-2px);
          border-color: rgba(255, 232, 178, 0.72);
          outline: none;
        }

        .cards-section h2 {
          margin: 0 0 0.8rem;
          font-size: clamp(1.16rem, 4.8vw, 1.75rem);
          color: #fdf3d3;
          letter-spacing: 0.02em;
        }

        .cards-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 0.9rem;
        }

        .payment-card {
          text-decoration: none;
          color: var(--text-main);
          border-radius: 18px;
          padding: 1rem;
          transition: transform 0.26s ease, box-shadow 0.26s ease, border-color 0.26s ease;
        }

        .payment-card:hover,
        .payment-card:focus-visible {
          transform: translateY(-3px);
          border-color: rgba(255, 232, 178, 0.56);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.1),
            0 26px 42px rgba(0, 0, 0, 0.4),
            0 0 0 1px rgba(239, 207, 130, 0.28);
          outline: none;
        }

        .card-badge {
          margin: 0;
          color: var(--gold-400);
          font-weight: 700;
          letter-spacing: 0.03em;
          font-size: 0.9rem;
        }

        .payment-card h3 {
          margin: 0.42rem 0 0;
          color: #fff;
          font-size: 1.15rem;
          line-height: 1.3;
        }

        .card-text {
          margin: 0.48rem 0 0;
          color: var(--text-soft);
          font-size: 0.96rem;
          line-height: 1.58;
        }

        .cta {
          margin-top: 0.85rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          min-height: 2.65rem;
          border-radius: 12px;
          border: 1px solid rgba(255, 232, 178, 0.62);
          background: linear-gradient(180deg, rgba(239, 207, 130, 0.28), rgba(214, 170, 70, 0.2));
          color: #fff6dc;
          font-weight: 700;
          letter-spacing: 0.02em;
        }

        .page-footer {
          margin-top: 1.4rem;
          text-align: center;
          color: var(--gold-400);
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          font-size: 0.78rem;
          opacity: 0.95;
          animation: revealUp 1.2s ease-out both;
        }

        @media (max-width: 767px) {
          .hero-mobile-hint {
            display: block;
          }

          .hero-image-frame {
            width: 100%;
          }

          .hero-strip-replacement {
            left: 4.0%;
            top: 62.8%;
            width: 64.0%;
            height: 10.2%;
            font-size: 9px;
            padding: 0 0.5rem;
          }

          .hero-hotspot-paypal {
            left: 4.0%;
            top: 37.0%;
            width: 64.0%;
            height: 10.2%;
          }

          .hero-hotspot-razorpay {
            left: 4.0%;
            top: 54.3%;
            width: 64.0%;
            height: 10.2%;
          }

          .hero-hotspot-whatsapp {
            left: 4.0%;
            top: 64.2%;
            width: 67.5%;
            height: 7.4%;
          }

          .hero-hotspot-website {
            left: 3.8%;
            top: 86.4%;
            width: 73.0%;
            height: 9.0%;
          }

          .hero-image-wrap {
            width: 100%;
            margin-inline: auto;
          }

          .hero-image {
            width: 100%;
            max-width: 100%;
            height: auto;
            object-fit: contain;
            object-position: center;
            margin-inline: auto;
            transform: none;
          }
        }

        @media (min-width: 768px) {
          .success-report-page {
            padding: 1.45rem 1.15rem 3rem;
          }

          .hero {
            grid-template-columns: 1.08fr 0.92fr;
            align-items: center;
            justify-items: stretch;
            gap: 1.15rem;
            padding: 1.3rem;
          }

          .hero-image-wrap {
            width: 100%;
            justify-self: center;
            margin-inline: auto;
          }

          .cards-section {
            margin-top: 1.55rem;
          }

          .share-section {
            margin-top: 1.2rem;
            padding: 1.1rem;
          }

          .cards-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 1rem;
          }

          .share-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (min-width: 1100px) {
          .hero {
            padding: 1.55rem;
            gap: 1.5rem;
          }

          .payment-card {
            padding: 1.1rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .aurora,
          .hero,
          .hero-image-wrap,
          .cards-section,
          .page-footer {
            animation: none !important;
          }

          .payment-card,
          .hero-image {
            transition: none !important;
          }
        }

        @keyframes drift {
          0%,
          100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(14px, -12px, 0);
          }
        }

        @keyframes revealUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </main>
  );
}
