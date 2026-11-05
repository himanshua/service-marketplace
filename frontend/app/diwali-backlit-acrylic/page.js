import styles from "./page.module.css";

const SITE_URL = "https://aheadterra.com";
const PAGE_URL = `${SITE_URL}/diwali-backlit-acrylic`;
const IMAGE_URL = `${SITE_URL}/images/diwali.jpg`;
const PAGE_TITLE = "Diwali Backlit Acrylic Decor: Rangoli & Akhand Jyoti | AheadTerra";
const PAGE_DESCRIPTION =
  "Custom backlit LED acrylic Diwali decor and devotional displays. Ask about rangoli or Akhand Jyoti-inspired designs. Enquiries from Lucknow, NCR, India and overseas; quotes and delivery are confirmed individually.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  keywords: [
    "Diwali backlit acrylic decor",
    "backlit LED acrylic rangoli",
    "LED rangoli panel",
    "Diwali acrylic light decoration",
    "Akhand Jyoti acrylic decor",
    "Akhand Jyoti backlit panel",
    "custom LED acrylic devotional display",
    "Diwali decoration Lucknow",
    "acrylic LED decor Delhi NCR",
    "custom Diwali decor India",
    "backlit acrylic decor USA",
    "international custom acrylic decor",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_IN",
    images: [{ url: IMAGE_URL, width: 1600, height: 1200, alt: "Illuminated acrylic Lakshmi and Ganesha devotional display examples" }],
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
      caption: "Illuminated acrylic Lakshmi and Ganesha devotional display examples for Diwali decor",
      representativeOfPage: true,
    },
    {
      "@type": "Service",
      "@id": `${PAGE_URL}#service`,
      name: "Custom Diwali backlit LED acrylic decor",
      serviceType: ["Backlit acrylic devotional displays", "Rangoli-inspired LED acrylic decor", "Akhand Jyoti-inspired decorative acrylic panels"],
      description: "Custom enquiries for illuminated acrylic Diwali decor. Design details, materials, dimensions, pricing and delivery are confirmed for each request before an order is accepted.",
      provider: { "@type": "Organization", name: "AheadTerra", url: SITE_URL, telephone: "+91-9336254564" },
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
        { "@type": "ListItem", position: 2, name: "Diwali Backlit Acrylic Decor", item: PAGE_URL },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Can I request a rangoli-inspired backlit acrylic design for Diwali?",
          acceptedAnswer: { "@type": "Answer", text: "Yes. Send your preferred rangoli motif, approximate size and reference artwork. We will confirm whether the requested design and finish can be made and provide a quote before you order." },
        },
        {
          "@type": "Question",
          name: "Do you make an Akhand Jyoti acrylic display?",
          acceptedAnswer: { "@type": "Answer", text: "You can enquire about an illuminated acrylic design inspired by an Akhand Jyoti. It is decorative backlit artwork, not a real flame or a replacement for a ritual diya." },
        },
        {
          "@type": "Question",
          name: "Where can I enquire from?",
          acceptedAnswer: { "@type": "Answer", text: "Enquiries are welcome from Lucknow, Delhi NCR, other parts of India, the USA and international customers. Feasibility, packing, shipping and delivery timing are confirmed for the destination before an order is accepted." },
        },
        {
          "@type": "Question",
          name: "How much does a custom Diwali acrylic light cost?",
          acceptedAnswer: { "@type": "Answer", text: "Pricing depends on the design, dimensions, material and lighting requirements. Share those details for a custom quote; no fixed price or delivery promise is implied until confirmed." },
        },
      ],
    },
  ],
};

const whatsappHref = `https://wa.me/919336254564?text=${encodeURIComponent(
  "Hello AheadTerra, I am interested in custom backlit LED acrylic Diwali decor. I would like to ask about a rangoli / Akhand Jyoti-inspired design. Please let me know the available options, size, price and delivery feasibility for my location."
)}`;

const faqs = [
  {
    question: "Can I request a rangoli-inspired backlit acrylic design for Diwali?",
    answer: "Yes—send your preferred motif, approximate dimensions and any reference artwork. We will confirm design feasibility, finish and quote before you place an order.",
  },
  {
    question: "Can the design feature an Akhand Jyoti?",
    answer: "You can ask for a decorative illuminated acrylic design inspired by an Akhand Jyoti. It is backlit artwork, not a real flame, diya or substitute for a ritual lamp.",
  },
  {
    question: "Do you accept enquiries from outside Lucknow?",
    answer: "Yes. Enquiries are welcome from Lucknow, Delhi NCR, across India, the USA and other countries. We confirm production feasibility, packing, shipping availability and timing for each destination before accepting an order.",
  },
  {
    question: "What information should I send for a quote?",
    answer: "Share the design or reference image, approximate width and height, preferred display style, lighting preference, quantity, destination city and the date by which you hope to receive it. Final options depend on what can be produced and shipped for your request.",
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
            <p className={styles.eyebrow}>Custom festive acrylic · LED illumination</p>
            <h1>Custom Backlit LED Acrylic Diwali Decor</h1>
            <p className={styles.lead}>
              Give your festive space a warm focal point with custom illuminated acrylic decor. Ask about Diwali rangoli-inspired patterns, devotional artwork and Akhand Jyoti-inspired decorative panels, made to your brief after design and delivery details are confirmed.
            </p>
            <div className={styles.actions}>
              <a className={styles.primaryButton} href={whatsappHref} target="_blank" rel="noopener noreferrer">Ask for options &amp; a quote</a>
              <a className={styles.secondaryButton} href="#design-options">Explore design ideas</a>
            </div>
            <p className={styles.locationNote}>Enquiries from Lucknow · Delhi NCR · India · USA · international destinations</p>
          </div>
          <figure className={styles.heroImage}>
            <img src="/images/diwali.jpg" alt="Two illuminated acrylic devotional displays featuring Lakshmi and Ganesha, shown as Diwali decor examples" width="1600" height="1200" fetchPriority="high" />
            <figcaption>Photo example: illuminated Lakshmi and Ganesha acrylic devotional displays. Rangoli and Akhand Jyoti-inspired designs are custom enquiries, subject to confirmation.</figcaption>
          </figure>
        </section>

        <section className={styles.intro}>
          <p className={styles.eyebrow}>Festive lighting with a personal touch</p>
          <h2>Custom Diwali LED acrylic decor, designed around your idea</h2>
          <p>
            Looking for <strong>backlit acrylic Diwali decoration</strong> or a distinctive <strong>Diwali sajawat</strong> idea? Share the motif you have in mind—traditional rangoli geometry, floral borders, a devotional image, or a symbolic Akhand Jyoti composition. We can discuss an illuminated acrylic concept and confirm what is practical for the requested size, artwork, finish and destination.
          </p>
          <p>
            The photograph on this page shows two finished devotional display examples with Lakshmi and Ganesha artwork. It is a real product example, not a picture of a rangoli or an Akhand Jyoti panel. If you have a specific reference, send it on WhatsApp so the available design and production options can be checked before quoting.
          </p>
        </section>

        <section className={styles.featureGrid} id="design-options" aria-labelledby="design-options-heading">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Ideas to discuss</p>
            <h2 id="design-options-heading">A festive acrylic light for your home, puja room or gifting plan</h2>
            <p>Every request is reviewed individually. These are design directions to enquire about, not a promise that every combination is currently available.</p>
          </div>
          <article className={styles.featureCard}>
            <span className={styles.featureNumber}>01</span>
            <h3>Backlit rangoli-inspired panel</h3>
            <p>Ask about a geometric, floral or diya-inspired rangoli motif translated into a decorative acrylic display with LED backlighting. Share the placement, approximate size and preferred colors.</p>
          </article>
          <article className={styles.featureCard}>
            <span className={styles.featureNumber}>02</span>
            <h3>Akhand Jyoti-inspired artwork</h3>
            <p>Enquire about a symbolic illuminated design for a festive display or devotional corner. This is decorative artwork only—not a real flame, oil lamp or substitute for a ritual diya.</p>
          </article>
          <article className={styles.featureCard}>
            <span className={styles.featureNumber}>03</span>
            <h3>Personalized devotional acrylic</h3>
            <p>Discuss a selected deity image, family name, greeting or seasonal artwork. Send only images you own or have permission to use; artwork suitability is confirmed before production.</p>
          </article>
        </section>

        <section className={styles.process} aria-labelledby="process-heading">
          <div>
            <p className={styles.eyebrow}>Simple enquiry process</p>
            <h2 id="process-heading">From Diwali decor idea to confirmed quote</h2>
          </div>
          <ol>
            <li><strong>Send your idea:</strong> share a reference image, motif, approximate dimensions, quantity and destination.</li>
            <li><strong>Confirm the details:</strong> we will discuss feasibility, artwork, materials, lighting options, price and estimated dispatch/delivery if available.</li>
            <li><strong>Approve before ordering:</strong> proceed only after the final design, quote, payment method and destination arrangements are agreed.</li>
          </ol>
        </section>

        <section className={styles.serviceArea} aria-labelledby="service-area-heading">
          <p className={styles.eyebrow}>Local enquiries · destination-aware service</p>
          <h2 id="service-area-heading">Diwali acrylic decor enquiries from Lucknow, NCR, India and overseas</h2>
          <p>
            Based around <strong>Lucknow, Uttar Pradesh</strong>, AheadTerra welcomes enquiries from nearby areas and customers farther away—including <strong>Delhi NCR</strong>, cities across India, and the <strong>United States</strong>. Customers in other countries are also welcome to ask about a custom order. Production capacity, packaging, carrier availability, customs requirements, charges and delivery timing vary by product and destination, so they are confirmed before any order is accepted.
          </p>
          <p>For customers searching for Diwali LED decor in Lucknow, custom acrylic festive lights in India, or an international Diwali gift idea, start with a no-obligation design enquiry. A request does not reserve stock or confirm a delivery date.</p>
        </section>

        <section className={styles.faq} aria-labelledby="faq-heading">
          <p className={styles.eyebrow}>Frequently asked questions</p>
          <h2 id="faq-heading">Diwali backlit acrylic decor FAQs</h2>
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
            <h2>Share your Diwali rangoli or Akhand Jyoti acrylic idea</h2>
            <p>Send your reference, preferred size and delivery location. We will confirm the available design, quote and delivery feasibility before you decide.</p>
          </div>
          <div className={styles.actions}>
            <a className={styles.primaryButton} href={whatsappHref} target="_blank" rel="noopener noreferrer">Enquire on WhatsApp</a>
            <a className={styles.secondaryButton} href="/acrylic-led-acp">View acrylic &amp; LED services</a>
          </div>
          <p className={styles.disclaimer}>Custom design and international delivery are subject to review and confirmation. No fixed price, stock status or delivery date is advertised on this page.</p>
        </section>
      </div>
    </main>
  );
}
