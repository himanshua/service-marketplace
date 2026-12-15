import { HomeRow } from "../components/HomeRow";

const SITE_URL = "https://aheadterra.com/furniture-services";
const WHATSAPP_URL = "https://wa.me/919336254564";

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: "Furniture and Carpentry Services in Lucknow, Delhi, UP and NCR | Terra Enterprises",
  description:
    "Terra Enterprises offers furniture making, custom carpentry, plywood and laminate work, wardrobes, TV units, office counters, and renovation support across Lucknow, Delhi, UP and NCR.",
  keywords: [
    "furniture services",
    "woodwork services",
    "carpentry services",
    "carpenter in lucknow",
    "carpenter in delhi",
    "furniture work in lucknow",
    "furniture work in delhi ncr",
    "modular furniture lucknow",
    "custom wardrobe lucknow",
    "plywood work lucknow",
    "laminate work lucknow",
    "kitchen cabinet carpenter",
    "office counter furniture",
    "tv panel wood work",
    "bed and storage furniture",
    "furniture repair and renovation",
    "wooden partition work",
    "shop furniture contractor",
    "deewan furniture design",
    "table carpenter near me",
    "counter design carpenter",
    "terra enterprises furniture",
    "aheadterra furniture services",
  ],
  authors: [{ name: "Himanshu Tiwari" }],
  creator: "Himanshu Tiwari",
  publisher: "Terra Enterprises",
  category: "Furniture and Carpentry Services",
  alternates: {
    canonical: "/furniture-services",
  },
  openGraph: {
    title: "Furniture, Wood Work and Carpentry Services | Terra Enterprises",
    description:
      "Custom furniture, plywood work, counters, tables, wardrobes, and complete carpentry support for homes, offices, and shops.",
    url: SITE_URL,
    siteName: "AheadTerra",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://aheadterra.com/images/carpenter-frame-1.jpg",
        width: 1200,
        height: 630,
        alt: "Custom furniture and carpentry by Terra Enterprises",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Furniture and Carpentry Services in Lucknow and Delhi NCR | Terra Enterprises",
    description:
      "Custom tables, counters, deewan, plywood work, and complete woodwork solutions by Terra Enterprises.",
    images: ["https://aheadterra.com/images/carpenter-frame-1.jpg"],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const CORE_SERVICES = [
  {
    title: "Custom Furniture Making",
    points: [
      "Deewan, sofa frame, side tables, storage benches",
      "Space-based design with practical dimensions",
      "Home and office furniture planning",
    ],
  },
  {
    title: "Plywood and Laminate Work",
    points: [
      "Calibrated plywood and block board work",
      "Laminate finishing with edge-band support",
      "Durable material guidance based on budget",
    ],
  },
  {
    title: "Counter and Display Units",
    points: [
      "Shop and reception counters",
      "Billing desk and display storage units",
      "Branding-friendly front elevation designs",
    ],
  },
  {
    title: "Table and Workstation Projects",
    points: [
      "Dining, study, office and conference tables",
      "Compact workstation for small office spaces",
      "On-site fitment and leveling support",
    ],
  },
  {
    title: "Wardrobe and Storage Solutions",
    points: [
      "Swing and sliding wardrobe models",
      "Loft storage and vertical utility planning",
      "Internal partition optimization for daily use",
    ],
  },
  {
    title: "Repair and Renovation",
    points: [
      "Furniture strengthening and re-polish work",
      "Hinge, channel, lock and handle replacement",
      "Partial redesign for old furniture sets",
    ],
  },
];

const MATERIAL_GUIDE = [
  {
    title: "Plywood Grade Selection",
    text: "We help you choose the right plywood grade based on moisture conditions, expected load, and usage type so furniture lasts longer.",
  },
  {
    title: "Hardware and Fittings",
    text: "Channel, hinge, lock, handle, and connector quality directly affects long-term experience. We suggest options according to your usage frequency.",
  },
  {
    title: "Finish and Look",
    text: "From matte laminate to glossy texture and wood grain look, we guide finishing choices based on lighting, wall color, and room style.",
  },
  {
    title: "Budget Planning",
    text: "Instead of generic estimates, we share practical cost ranges by material and size so you can decide in phases without compromising structure.",
  },
];

const LOCAL_SEO_BLOCKS = [
  {
    title: "Furniture Work in Lucknow for Homes and Shops",
    text: "If you are searching for furniture work in Lucknow, we support home setups, office workstations, and shop interiors with practical timelines and clean finishing.",
  },
  {
    title: "Carpentry Services in Delhi NCR",
    text: "For Delhi, Noida, Ghaziabad, and Gurugram requirements, we coordinate project scope and delivery plan based on site details, dimensions, and urgency.",
  },
  {
    title: "Custom Deewan and Table Work",
    text: "Need custom deewan or table dimensions? Share your room size and usage. We suggest frame design, storage options, and finishing combinations.",
  },
  {
    title: "Office Counter and Reception Furniture",
    text: "Businesses can order reception counters, billing desks, and display units with cable-friendly planning and practical space utilization.",
  },
  {
    title: "Plywood Furniture for Long-Term Use",
    text: "We prioritize structural stability and clean fitment for regular-use furniture, especially in rental properties, clinics, and office spaces.",
  },
  {
    title: "Wardrobe and Storage Carpentry",
    text: "From compact rooms to full wall wardrobes, we build storage-focused solutions that balance access, partition design, and usable volume.",
  },
  {
    title: "Renovation-Friendly Wood Work",
    text: "If you already have old furniture, we can redesign or upgrade selected parts to save cost while improving function and appearance.",
  },
  {
    title: "Shop Furniture in UP Markets",
    text: "Retail and local businesses in Lucknow and nearby UP markets can order counters, shelves, and panel furniture suitable for daily customer flow.",
  },
  {
    title: "Fast Response on WhatsApp",
    text: "For faster quote, send size, photos, location, and timeline on WhatsApp. We reply with material options and practical work sequence.",
  },
  {
    title: "Transparent Work Process",
    text: "You get clear steps from measurement and material selection to fabrication and fitment, so there is no confusion during execution.",
  },
];

const QUICK_QUOTE_POINTS = [
  "Furniture type: deewan, counter, table, wardrobe, partition",
  "Approx dimensions and quantity",
  "Material preference: plywood, laminate, veneer, polish",
  "Site location: Lucknow, Delhi, UP, NCR",
  "Timeline and urgency",
];

const GALLERY_IMAGES = [
  { src: "/images/deewan.jpeg", alt: "Custom deewan woodwork sample" },
  { src: "/images/counter.jpeg", alt: "Custom counter furniture sample" },
  { src: "/images/table.jpeg", alt: "Custom table carpentry sample" },
  { src: "/images/ply.jpeg", alt: "Plywood furniture finishing sample" },
  { src: "/images/carpenter-frame-1.jpg", alt: "Furniture work sample 1" },
  { src: "/images/carpenter-frame-2.jpg", alt: "Furniture work sample 2" },
  { src: "/images/carpenter-frame-3.jpg", alt: "Furniture work sample 3" },
  { src: "/images/carpenter-frame-4.jpg", alt: "Furniture work sample 4" },
];

const FAQ_ITEMS = [
  {
    q: "What furniture services do you provide?",
    a: "We provide custom furniture making, plywood and laminate work, counters, tables, wardrobe projects, and furniture renovation services.",
  },
  {
    q: "Do you handle projects outside Lucknow?",
    a: "Yes. We support Lucknow, Delhi, and NCR projects based on scope, timeline, and site details.",
  },
  {
    q: "How do I get a quote quickly?",
    a: "Send your requirement with dimensions, photos, location, and deadline on WhatsApp. We share material options and estimate.",
  },
  {
    q: "Can I choose material according to budget?",
    a: "Yes. We provide practical options in plywood grade, laminate finish, and hardware quality so you can match project cost with usage needs.",
  },
  {
    q: "Do you do repair and modification work too?",
    a: "Yes. We handle strengthening, polish updates, hardware replacement, and partial redesign for existing furniture.",
  },
];

export default function FurnitureServicesPage() {
  return (
    <main data-cms-section="hero" className="home-main at-landing-shell" style={{ margin: "16px auto", padding: "0 8px" }}>
      <section className="at-landing-banner" style={{ marginBottom: 14 }}>
        <p className="at-landing-banner-kicker">AheadTerra Landing</p>
        <h1 data-cms-field="title" className="at-landing-banner-title">Furniture, Wood Work and Carpentry Services</h1>
        <p data-cms-field="subtitle" className="at-landing-banner-text">
          Terra Enterprises provides custom furniture making, plywood work, counters, tables, wardrobes, and carpentry support for Lucknow, Delhi, UP and NCR.
        </p>
        <div className="at-landing-banner-actions">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-primary">
            Start Now
          </a>
          <a href="/services" className="at-cta-btn at-cta-secondary">
            Explore More
          </a>
        </div>
      </section>

      <div className="home-container" style={{ flexDirection: "column", padding: 0, maxWidth: "100%" }}>
        <HomeRow
          id="furniture-services-menu"
          label="Services Menu"
          imgSrc="/images/deewan.jpeg"
          imgAlt="Custom furniture workmanship by Terra Enterprises"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Furniture Services Navigation</h2>
          <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.6 }}>
            Explore the quick quote section, core services, material guide, local coverage, gallery, and contact details.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a href="#fast-quote-furniture" className="at-chip-link">Get Quote Fast</a>
            <a href="#furniture-services-list" className="at-chip-link">Core Services</a>
            <a href="#furniture-material-guide" className="at-chip-link">Material Guide</a>
            <a href="#furniture-local-seo" className="at-chip-link">Lucknow and Delhi Coverage</a>
            <a href="#furniture-gallery" className="at-chip-link">Work Gallery</a>
            <a href="#contact-terra-furniture" className="at-chip-link">Contact and Address</a>
            <a href="#furniture-faq" className="at-chip-link">FAQ</a>
          </div>
        </HomeRow>

        <HomeRow
          id="fast-quote-furniture"
          label="Get Quote Fast"
          imgSrc="/images/counter.jpeg"
          imgAlt="Carpentry work sample for home and office furniture"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Need Furniture or Carpentry Work? Call or WhatsApp Now</h2>
          <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.62 }}>
            Send your furniture requirement on WhatsApp with dimensions, photos, and location. We reply with a practical estimate and the next step.
          </p>
          <ul style={{ margin: "0 0 10px", paddingLeft: 18, color: "#1f2a44", lineHeight: 1.6 }}>
            {QUICK_QUOTE_POINTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a href="tel:+919336254564" className="at-cta-btn at-cta-primary">Call: +91 9336254564</a>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-whatsapp">WhatsApp Quote</a>
          </div>
        </HomeRow>

        <HomeRow
          id="furniture-services-list"
          label="Furniture and Carpentry"
          imgSrc="/images/table.jpeg"
          imgAlt="Custom furniture design and finishing sample"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Core Furniture and Woodwork Services</h2>
          <p style={{ margin: "0 0 12px", color: "#1f2a44", lineHeight: 1.6 }}>
            We handle both fresh furniture projects and improvement work for existing setups. Services are planned around actual usage, durability, and available budget.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
            {CORE_SERVICES.map((service) => (
              <article
                key={service.title}
                style={{
                  border: "1px solid #d9e2ec",
                  borderRadius: 12,
                  padding: 10,
                  background: "#f8fbff",
                }}
              >
                <h3 style={{ margin: "0 0 8px", color: "#0d366e", fontSize: 18 }}>{service.title}</h3>
                <ul style={{ margin: 0, paddingLeft: 18, color: "#1f2a44", lineHeight: 1.6 }}>
                  {service.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="furniture-material-guide"
          label="Material and Budget Guide"
          imgSrc="/images/ply.jpeg"
          imgAlt="Plywood and carpentry finishing sample"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>How We Plan Material and Budget</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {MATERIAL_GUIDE.map((item) => (
              <article key={item.title} style={{ border: "1px solid #e3ebf7", borderRadius: 10, padding: 10, background: "#f8fbff" }}>
                <h3 style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>{item.title}</h3>
                <p style={{ margin: 0, color: "#1f2a44", lineHeight: 1.6 }}>{item.text}</p>
              </article>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="furniture-local-seo"
          label="Local Coverage"
          imgSrc="/images/deewan.jpeg"
          imgAlt="Furniture and carpentry services in Lucknow and Delhi NCR"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Furniture Services in Lucknow, Delhi, UP and NCR</h2>
          <p style={{ margin: "0 0 12px", color: "#1f2a44", lineHeight: 1.65 }}>
            We handle furniture work in Lucknow, Delhi, UP, and NCR for homes, offices, shops, and renovation projects.
            If your work is urgent, call or WhatsApp for quick coordination.
          </p>
          <div style={{ display: "grid", gap: 10 }}>
            {LOCAL_SEO_BLOCKS.map((block) => (
              <article key={block.title} style={{ border: "1px solid #d9e2ec", borderRadius: 12, padding: 12, background: "#f8fbff" }}>
                <h3 style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 17 }}>{block.title}</h3>
                <p style={{ margin: 0, color: "#1f2a44", lineHeight: 1.62 }}>{block.text}</p>
              </article>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="furniture-gallery"
          label="Work Gallery"
          imgSrc="/images/counter.jpeg"
          imgAlt="Furniture work gallery preview"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Furniture Work Visuals</h2>
          <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.6 }}>
            Woodwork gallery showing counters, tables, deewan, plywood finishes, and additional furniture project visuals.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            {GALLERY_IMAGES.map((item) => (
              <figure key={item.src} style={{ margin: 0, border: "1px solid #d9e2ec", borderRadius: 12, overflow: "hidden", background: "#f8fbff" }}>
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  decoding="async"
                  style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }}
                />
                <figcaption style={{ padding: "8px 10px", color: "#1f2a44", fontSize: 13 }}>{item.alt}</figcaption>
              </figure>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="contact-terra-furniture"
          label="Contact Terra Enterprises"
          imgSrc="/images/Terra2.png"
          imgAlt="Terra Enterprises furniture contact details"
          imgStyle={{ objectFit: "contain" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 8px", color: "#7c2d12" }}>Contact and Address</h2>
          <p style={{ margin: "0 0 8px", color: "#1f2a44", lineHeight: 1.6 }}>
            Business Name: <strong>Terra Enterprises</strong>
            <br />
            Contact Person: <strong>Himanshu Tiwari</strong>
            <br />
            Phone: <a href="tel:+919336254564">+91 9336254564</a>
            <br />
            Email: <a href="mailto:himanshu@aheadterra.com">himanshu@aheadterra.com</a>
            <br />
            Address: <strong>Lucknow, Uttar Pradesh, India</strong>
            <br />
            GSTIN: <strong>09AIIPT4568L2ZC</strong>
          </p>
          <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.6 }}>
            For furniture and carpentry inquiries in Lucknow, Delhi, UP, and NCR, call or WhatsApp directly with your requirement.
            We share a clear estimate, timeline, and material options before the work starts.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a href="tel:+919336254564" className="at-cta-btn at-cta-primary">Call Now</a>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-whatsapp">Chat on WhatsApp</a>
            <a href="https://www.aheadterra.com" target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-secondary">Visit Website</a>
          </div>
        </HomeRow>

        <HomeRow
          id="furniture-faq"
          label="FAQ"
          imgSrc="/images/table.jpeg"
          imgAlt="Furniture and carpentry frequently asked questions"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Furniture Services FAQ</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {FAQ_ITEMS.map((item) => (
              <article key={item.q} style={{ border: "1px solid #e3ebf7", borderRadius: 10, padding: 10, background: "#f8fbff" }}>
                <h3 style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>{item.q}</h3>
                <p style={{ margin: 0, color: "#1f2a44", lineHeight: 1.6 }}>{item.a}</p>
              </article>
            ))}
          </div>
        </HomeRow>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": `${SITE_URL}#webpage`,
                url: SITE_URL,
                name: "Furniture, Wood Work and Carpentry Services | Terra Enterprises",
                description:
                  "Professional furniture and carpentry services including custom furniture, plywood work, counters, tables, wardrobes, and renovation support.",
              },
              {
                "@type": "ProfessionalService",
                "@id": `${SITE_URL}#service`,
                name: "Terra Enterprises Furniture and Carpentry Services",
                url: SITE_URL,
                priceRange: "$$",
                areaServed: [
                  { "@type": "City", name: "Lucknow" },
                  { "@type": "City", name: "Delhi" },
                  { "@type": "City", name: "Noida" },
                  { "@type": "City", name: "Ghaziabad" },
                  { "@type": "City", name: "Gurugram" },
                  { "@type": "State", name: "Uttar Pradesh" },
                  { "@type": "AdministrativeArea", name: "NCR" },
                ],
                serviceType: [
                  "Furniture Services",
                  "Woodwork Services",
                  "Carpentry Services",
                  "Custom Deewan and Table Work",
                  "Plywood and Laminate Furniture Work",
                  "Counter and Reception Furniture",
                  "Wardrobe and Storage Carpentry",
                ],
                telephone: "+91-9336254564",
                email: "himanshu@aheadterra.com",
                address: {
                  "@type": "PostalAddress",
                  addressLocality: "Lucknow",
                  addressRegion: "Uttar Pradesh",
                  addressCountry: "IN",
                },
                provider: {
                  "@type": "Organization",
                  name: "Terra Enterprises",
                  sameAs: [
                    "https://www.aheadterra.com",
                    "https://www.instagram.com/aheadterra",
                  ],
                },
                contactPoint: [
                  {
                    "@type": "ContactPoint",
                    telephone: "+91-9336254564",
                    contactType: "customer service",
                    areaServed: ["IN", "Delhi NCR", "Uttar Pradesh"],
                    availableLanguage: ["en", "hi"],
                  },
                ],
              },
              {
                "@type": "FAQPage",
                mainEntity: FAQ_ITEMS.map((item) => ({
                  "@type": "Question",
                  name: item.q,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: item.a,
                  },
                })),
              },
            ],
          }),
        }}
      />
    </main>
  );
}
