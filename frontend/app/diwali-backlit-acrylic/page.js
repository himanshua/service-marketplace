import styles from "./page.module.css";
import Image from "next/image";

const SITE_URL = "https://aheadterra.com";
const PAGE_URL = `${SITE_URL}/diwali-backlit-acrylic`;
const IMAGE_URL = `${SITE_URL}/images/diwali.jpg`;
const GALLERY_IMAGES = [
  {
    src: "/images/diwali1.png",
    alt: "Round blue LED backlit acrylic Akhand Jyoti themed photo display example from Terra Enterprises, Lucknow",
    caption: "Akhand Jyoti-inspired circular photo display",
  },
  {
    src: "/images/diwali2.png",
    alt: "LED backlit acrylic Ganesha photo frame with warm illuminated border, a Diwali display example",
    caption: "Warm-lit Ganesha acrylic photo frame",
  },
  {
    src: "/images/diwali3.png",
    alt: "Multiple illuminated acrylic devotional photo displays with Ganesha artwork",
    caption: "A selection of devotional backlit photo displays",
  },
];
const PAGE_TITLE = "Backlit Photo Frames in Lucknow | Terra Enterprises";
const PAGE_DESCRIPTION =
  "Custom LED backlit acrylic photo frames in Lucknow from Terra Enterprises. Explore devotional and Diwali photo displays; send your image, size and location for a quote. Delivery is confirmed per order.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  keywords: [
    "backlit photo frame Lucknow",
    "LED backlit photo frame Lucknow",
    "custom backlit acrylic photo frame",
    "backlit photo printing Lucknow",
    "LED acrylic photo frame Diwali",
    "illuminated devotional photo frame",
    "backlit Lakshmi Ganesha photo frame",
    "custom Diwali photo display",
    "custom acrylic photo light Uttar Pradesh",
    "Terra Enterprises Lucknow backlit photo",
    "backlit photo frame India",
    "custom LED photo frame international delivery",
    "rangoli inspired backlit photo display",
    "Akhand Jyoti inspired acrylic photo decor",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_IN",
    images: [
      { url: IMAGE_URL, width: 1600, height: 1200, alt: "Illuminated acrylic Lakshmi and Ganesha devotional display examples" },
      ...GALLERY_IMAGES.map(({ src, alt }) => ({ url: `${SITE_URL}${src}`, alt })),
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [IMAGE_URL],
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      mainEntity: { "@id": `${PAGE_URL}#service` },
      primaryImageOfPage: { "@id": `${PAGE_URL}#primary-image` },
      inLanguage: "en-IN",
    },
    {
      "@type": "ImageObject",
      "@id": `${PAGE_URL}#primary-image`,
      contentUrl: IMAGE_URL,
      url: IMAGE_URL,
      caption: "Backlit acrylic devotional photo displays featuring Lakshmi and Ganesha, offered as custom photo-display examples by Terra Enterprises in Lucknow",
      representativeOfPage: true,
    },
    ...GALLERY_IMAGES.map((image, index) => ({
      "@type": "ImageObject",
      "@id": `${PAGE_URL}#gallery-image-${index + 1}`,
      contentUrl: `${SITE_URL}${image.src}`,
      url: `${SITE_URL}${image.src}`,
      caption: image.caption,
    })),
    {
      "@type": "Service",
      "@id": `${PAGE_URL}#service`,
      name: "Custom backlit LED acrylic photo frames and devotional photo displays",
      serviceType: ["Backlit photo frames", "LED acrylic photo displays", "Custom devotional photo displays", "Diwali photo decor"],
      description: "Terra Enterprises in Lucknow accepts enquiries for custom backlit LED acrylic photo displays, including devotional and Diwali photo designs. Image, size, finish, pricing and delivery are confirmed individually before an order is accepted.",
      provider: {
        "@type": "LocalBusiness",
        name: "Terra Enterprises",
        url: `${SITE_URL}/printing-services`,
        telephone: "+91-9336254564",
        address: { "@type": "PostalAddress", addressLocality: "Lucknow", addressRegion: "Uttar Pradesh", addressCountry: "IN" },
      },
      areaServed: [
        { "@type": "City", name: "Lucknow" },
        { "@type": "AdministrativeArea", name: "Delhi NCR" },
        { "@type": "Country", name: "India" },
        { "@type": "Country", name: "United States" },
        { "@type": "Place", name: "International destinations, subject to confirmation" },
      ],
      image: { "@id": `${PAGE_URL}#primary-image` },
      url: PAGE_URL,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Backlit Photo Frames", item: PAGE_URL },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Can Terra Enterprises make a backlit photo frame in Lucknow?",
          acceptedAnswer: { "@type": "Answer", text: "Terra Enterprises in Lucknow accepts enquiries for custom backlit LED acrylic photo displays. Share the photo or artwork, approximate size, quantity and intended use to confirm feasibility and receive a quote." },
        },
        {
          "@type": "Question",
          name: "Can I use my own Diwali or devotional photo?",
          acceptedAnswer: { "@type": "Answer", text: "You can ask about using a photo or artwork that you own or have permission to reproduce. Image quality, layout, size, lighting and production suitability must be checked before the design is confirmed." },
        },
        {
          "@type": "Question",
          name: "Where can Terra Enterprises deliver backlit photo frames?",
          acceptedAnswer: { "@type": "Answer", text: "Terra Enterprises is based in Lucknow, Uttar Pradesh. Enquiries are welcome from Delhi NCR, across India, the USA and other countries; shipping coverage, cost and timing are confirmed for each destination before ordering." },
        },
        {
          "@type": "Question",
          name: "How much does a custom LED backlit photo frame cost?",
          acceptedAnswer: { "@type": "Answer", text: "The quote depends on dimensions, image preparation, acrylic and lighting specifications, quantity and destination. Share these details for a current quote; price and delivery are confirmed before order acceptance." },
        },
      ],
    },
  ],
};

const whatsappHref = `https://wa.me/919336254564?text=${encodeURIComponent(
  "Hello Terra Enterprises, I am inquiring about a custom backlit LED acrylic photo frame in Lucknow. I have a Diwali/devotional photo or design in mind. Please let me know photo requirements, size options, price and delivery feasibility for my location."
)}`;

const faqs = [
  {
    question: "Can Terra Enterprises make a backlit photo frame in Lucknow?",
    answer: "Terra Enterprises in Lucknow accepts enquiries for custom backlit LED acrylic photo displays. Share your photo or artwork, approximate size, quantity and intended use to check feasibility and receive a quote.",
  },
  {
    question: "Can I use my own Diwali or devotional photo?",
    answer: "You can ask about using a photo or artwork that you own or have permission to reproduce. Image quality, layout, dimensions, lighting and production suitability are checked before the design is confirmed.",
  },
  {
    question: "Where can Terra Enterprises deliver backlit photo frames?",
    answer: "Terra Enterprises is based in Lucknow, Uttar Pradesh. Enquiries are welcome from Delhi NCR, across India, the USA and other countries. Shipping serviceability, cost and delivery timing are confirmed for each destination before ordering.",
  },
  {
    question: "What information do I need for a backlit photo frame quote?",
    answer: "Send your photo or design reference, desired width and height, quantity, preferred display style and destination city or postal code. Terra Enterprises will review the image and confirm available options, price and delivery estimate.",
  },
];

export default function DiwaliBacklitAcrylicPage() {
  return (
    <main className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <div className={styles.container}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <a href="/">Home</a><span aria-hidden="true">/</span><span>Diwali backlit acrylic decor</span>
        </nav>

        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Terra Enterprises · Lucknow, Uttar Pradesh</p>
            <h1>Custom Backlit LED Photo Frames in Lucknow</h1>
            <p className={styles.lead}>
              Turn a favorite photo into a glowing display with a custom backlit acrylic photo frame. Terra Enterprises in Lucknow welcomes enquiries for devotional portraits, family photos and Diwali photo displays, with LED lighting options and artwork suitability confirmed before production.
            </p>
            <div className={styles.actions}>
              <a className={styles.primaryButton} href={whatsappHref} target="_blank" rel="noopener noreferrer">Get a backlit photo frame quote</a>
              <a className={styles.secondaryButton} href="#design-options">See photo display ideas</a>
            </div>
            <p className={styles.locationNote}>Made-to-order enquiries from Lucknow · Delhi NCR · India · USA · overseas</p>
          </div>
          <figure className={styles.heroImage}>
            <img src="/images/diwali.jpg" alt="Two LED backlit acrylic photo frames displaying devotional Lakshmi and Ganesha artwork by Terra Enterprises, Lucknow" width="1600" height="1200" fetchPriority="high" />
            <figcaption>Backlit acrylic photo display examples featuring Lakshmi and Ganesha artwork. Ask Terra Enterprises about adapting your own suitable photo or devotional image.</figcaption>
          </figure>
        </section>

        <section className={styles.gallery} aria-labelledby="diwali-gallery-heading">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>More photo examples</p>
            <h2 id="diwali-gallery-heading">Backlit acrylic photo frames by Terra Enterprises</h2>
            <p>Browse additional LED devotional and festive display examples. Ask us about photo suitability, size, lighting, pricing and delivery for your location.</p>
          </div>
          <div className={styles.galleryGrid}>
            {GALLERY_IMAGES.map((image) => (
              <figure className={styles.galleryCard} key={image.src}>
                <a href={image.src} target="_blank" rel="noopener noreferrer" aria-label={`Open full-size image: ${image.caption}`}>
                  <Image
                    src={image.src}
                    alt={image.alt}
                    width={2400}
                    height={1792}
                    sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                    quality={82}
                    loading="lazy"
                  />
                </a>
                <figcaption>{image.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className={styles.intro}>
          <p className={styles.eyebrow}>Your photo · acrylic display · LED backlighting</p>
          <h2>Backlit photo frames for Diwali, devotional spaces and thoughtful gifts</h2>
          <p>
            Looking for a <strong>backlit photo frame in Lucknow</strong> or a distinctive Diwali gift? A photo printed or displayed behind acrylic with LED backlighting can make family portraits, devotional imagery and festive artwork stand out as a home display. Share the image, preferred size and intended use so Terra Enterprises can check the available material, finish and lighting options.
          </p>
          <p>
            The photograph above shows two devotional backlit photo-display examples featuring Lakshmi and Ganesha. It is a product example, not a finished rangoli panel or Akhand Jyoti lamp. You may enquire about a rangoli-inspired photo layout or Akhand Jyoti-themed artwork; these are design requests and must be reviewed before availability can be confirmed.
          </p>
        </section>

        <section className={styles.featureGrid} id="design-options" aria-labelledby="design-options-heading">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Ideas to discuss</p>
            <h2 id="design-options-heading">Photo display ideas for home, puja room and Diwali gifting</h2>
            <p>Send your own photo or artwork reference. Image, dimensions, print method and lighting compatibility are reviewed before a final quote.</p>
          </div>
          <article className={styles.featureCard}>
            <span className={styles.featureNumber}>01</span>
            <h3>Personalized backlit photo frame</h3>
            <p>Make a family portrait, celebration photo or personal image the focus of a custom LED acrylic display. Send a high-resolution image and target frame dimensions for an initial suitability check.</p>
          </article>
          <article className={styles.featureCard}>
            <span className={styles.featureNumber}>02</span>
            <h3>Diwali devotional photo display</h3>
            <p>Use a suitable Lakshmi, Ganesha or other devotional image for a festive illuminated display. Customers are responsible for having permission to reproduce submitted photos or artwork.</p>
          </article>
          <article className={styles.featureCard}>
            <span className={styles.featureNumber}>03</span>
            <h3>Rangoli or Akhand Jyoti theme</h3>
            <p>Ask about a rangoli-inspired border or Akhand Jyoti-themed artwork around your photo. These are custom concepts, subject to artwork, material, safety and production review.</p>
          </article>
        </section>

        <section className={styles.process} aria-labelledby="process-heading">
          <div>
            <p className={styles.eyebrow}>Simple enquiry process</p>
            <h2 id="process-heading">How to request your custom photo light</h2>
          </div>
          <ol>
            <li><strong>Share your photo:</strong> send the image, desired dimensions, quantity and delivery location to Terra Enterprises on WhatsApp.</li>
            <li><strong>Check suitability:</strong> confirm image quality, layout, acrylic and LED options, price, packaging and estimated delivery before ordering.</li>
            <li><strong>Approve before ordering:</strong> proceed only after the final design, quote, payment method and destination arrangements are agreed.</li>
          </ol>
        </section>

        <section className={styles.serviceArea} aria-labelledby="service-area-heading">
          <p className={styles.eyebrow}>Terra Enterprises · Lucknow, Uttar Pradesh</p>
          <h2 id="service-area-heading">Backlit photo frames by Terra Enterprises in Lucknow</h2>
          <p>
            <strong>Terra Enterprises</strong> is based in Lucknow, Uttar Pradesh. Customers can enquire locally and from Delhi NCR, other cities across India, the USA and overseas. Local production or collection arrangements, shipping coverage, packaging, customs charges and delivery estimates depend on the specific frame and destination; confirm these details before placing an order.
          </p>
          <p>For a related range of design, printing and plotting services in Lucknow, see <a href="/printing-services">Terra Enterprises printing services</a>. For a backlit photo frame quote, message the photo, approximate size and delivery location directly.</p>
        </section>

        <section className={styles.faq} aria-labelledby="faq-heading">
          <p className={styles.eyebrow}>Frequently asked questions</p>
          <h2 id="faq-heading">Backlit photo frame FAQs</h2>
          <div className={styles.faqGrid}>
            {faqs.map((item) => (
              <article className={styles.faqItem} key={item.question}>
                <h3>{item.question}</h3>
                <p>{item.answer}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.finalCta}>
          <div>
            <p className={styles.eyebrow}>Have a design in mind?</p>
            <h2>Get a custom backlit photo frame quote from Terra Enterprises</h2>
            <p>Send your photo, approximate dimensions, quantity and delivery location. Terra Enterprises will review the brief and confirm available options, price and delivery feasibility before you decide.</p>
          </div>
          <div className={styles.actions}>
            <a className={styles.primaryButton} href={whatsappHref} target="_blank" rel="noopener noreferrer">WhatsApp Terra Enterprises</a>
            <a className={styles.secondaryButton} href="/printing-services">More Terra Enterprises services</a>
          </div>
          <p className={styles.disclaimer}>Custom design and international delivery are subject to review and confirmation. No fixed price, stock status or delivery date is advertised on this page.</p>
        </section>
      </div>
    </main>
  );
}
