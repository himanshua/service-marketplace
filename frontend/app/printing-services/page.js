import { HomeRow } from "../components/HomeRow";
import PrintingAdvanceSelector from "./PrintingAdvanceSelector";
import { fetchWebsiteSection, serializeCmsJsonLd } from "../../lib/websiteContent";
import { mergePrintingFaq, PRINTING_DETAIL_TEXT } from "../../lib/pageVisualContent";

const SITE_URL = "https://aheadterra.com/printing-services";
const WHATSAPP_URL = "https://wa.me/919336254564";

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: "Design, Printing and Plotting in Lucknow, Delhi, UP and NCR | Terra Enterprises",
  description:
    "Terra Enterprises offers design, printing and plotting services across Lucknow, Delhi, UP and NCR: flex banner printing, eco solvent printing, vinyl printing, radium signage, CAD plotting, sticker cutting and custom branding.",
  keywords: [
    "printing services",
    "plotting services",
    "printing shop in lucknow",
    "printing shop in kanpur",
    "printing shop in delhi",
    "printing shop in ncr",
    "print shop in up",
    "design print plot lucknow",
    "design print plot delhi",
    "print and plot delhi ncr",
    "printing and plotting up ncr",
    "radium design lucknow",
    "sticker cutting lucknow",
    "vinyl branding delhi ncr",
    "urgent banner printing lucknow",
    "same day printing lucknow",
    "same day flex printing delhi ncr",
    "custom sticker printing lucknow",
    "truck bus radium sticker up",
    "shop board printing delhi ncr",
    "fast plotting service lucknow",
    "print quote on whatsapp",
    "best printing shop sitapur road lucknow",
    "print and plot near me",
    "flex printing lucknow",
    "flex printing kanpur",
    "uv printing lucknow",
    "uv printing kanpur",
    "eco solvent printer lucknow",
    "vinyl printing machine lucknow",
    "large format printer lucknow",
    "printing machine services lucknow",
    "print shop near gomti nagar",
    "print shop near alambagh",
    "print shop near hazratganj",
    "print shop near indira nagar",
    "print shop near palika bazar kapoorthala",
    "printing services kapoorthala lucknow",
    "signage printing uttar pradesh",
    "eco solvent printing lucknow",
    "vinyl printing lucknow",
    "radium signage lucknow",
    "CAD plotting lucknow",
    "sunboard print lucknow",
    "printing in unnao",
    "printing in barabanki",
    "radium printing",
    "radium signage",
    "flex printing",
    "eco solvent printing",
    "vinyl printing",
    "custom branding",
    "printing and plotting in Lucknow",
    "Terra Enterprises",
    "Himanshu Tiwari",
    "AheadTerra services",
  ],
  authors: [{ name: "Himanshu Tiwari" }],
  creator: "Himanshu Tiwari",
  publisher: "Terra Enterprises",
  category: "Printing and Plotting Services",
  alternates: {
    canonical: "/printing-services",
  },
  openGraph: {
    title: "Design, Printing and Plotting in Lucknow, Delhi, UP and NCR | Terra Enterprises",
    description:
      "Get complete design, printing and plotting support for signage, branding, and custom marketing material across Lucknow, Delhi, UP and NCR.",
    url: SITE_URL,
    siteName: "AheadTerra",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://aheadterra.com/images/Terra2.png",
        width: 1200,
        height: 630,
        alt: "Printing and plotting services by Terra Enterprises",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Design, Printing and Plotting in Lucknow, Delhi and NCR | Terra Enterprises",
    description:
      "Flex, eco solvent, vinyl, radium signage, sticker cutting, and plotting services for Lucknow, Delhi, UP and NCR.",
    images: ["https://aheadterra.com/images/Terra2.png"],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const SERVICE_LIST = [
  {
    title: "Large Format Plotting",
    points: [
      "CAD and architectural plotting",
      "Blueprint plotting with clear line quality",
      "A0, A1, A2 and custom sheet support",
    ],
  },
  {
    title: "Radium and Reflective Signage",
    points: [
      "Reflective radium stickers for visibility",
      "Safety and directional reflective signage",
      "Custom size radium labels and symbols",
    ],
  },
  {
    title: "Flex Banner Printing",
    points: [
      "Outdoor and indoor promotional banners",
      "Shop opening, event, and campaign flex",
      "Finishing options with eyelets and hemming",
    ],
  },
  {
    title: "Eco Solvent Printing",
    points: [
      "Durable eco solvent print for branding",
      "High color consistency for premium visuals",
      "Good weather resistance for outdoor use",
    ],
  },
  {
    title: "Vinyl Printing and Cutting",
    points: [
      "Self-adhesive vinyl for glass and wall branding",
      "One-way vision and display vinyl options",
      "Custom die-cut lettering and logos",
    ],
  },
  {
    title: "Custom Printing Packages",
    points: [
      "Combo packages for business launch branding",
      "Design plus print plus installation planning",
      "Custom quantity and size based quotations",
    ],
  },
  {
    title: "Corporate and Retail Branding",
    points: [
      "In-store branding kits for retail outlets",
      "Office branding panels and directional signs",
      "Campaign-based branding execution support",
    ],
  },
];

const FAQ_ITEMS = [
  {
    q: "What printing services do you provide?",
    a: "We provide plotting, flex printing, eco solvent printing, vinyl printing, and custom branding print solutions.",
  },
  {
    q: "Can I get custom sizes and bulk order pricing?",
    a: "Yes. We provide custom size production and volume-based quotations for business and event requirements.",
  },
  {
    q: "Do you support urgent orders?",
    a: "Yes, urgent orders are available based on production queue and material availability. Contact us on WhatsApp for a quick timeline.",
  },
  {
    q: "How do I place an order?",
    a: "Share your size, quantity, and artwork details by WhatsApp or email. We confirm quote, timeline, and delivery process.",
  },
  {
    q: "Do you take Delhi NCR printing orders?",
    a: "Yes. We handle design, print, and plotting requests for Delhi, Noida, Ghaziabad, Gurugram, and nearby NCR areas based on order size and dispatch schedule.",
  },
  {
    q: "Can I get same-day or next-day printing?",
    a: "For many jobs, yes. Same-day or next-day delivery depends on artwork readiness, size, quantity, and current queue. Call or WhatsApp for a quick confirmation.",
  },
  {
    q: "What details should I send for a faster quote?",
    a: "Send material type, size, quantity, location, and delivery deadline. If possible, share artwork too. This helps us send an accurate quote quickly.",
  },
  {
    q: "Which number should I call for immediate print booking?",
    a: "Call or WhatsApp +91 9336254564 for immediate response on print, plot, and branding requirements.",
  },
];

const FAST_QUOTE_CHECKLIST = [
  "Material: flex, vinyl, radium, sunboard, or plotting paper",
  "Size and quantity",
  "Delivery location: Lucknow, Delhi, UP, or NCR",
  "Delivery deadline and urgency",
  "Artwork file (if available)",
];

const WHY_CALL_US_POINTS = [
  "Direct owner-level response on phone/WhatsApp",
  "Practical timelines and transparent pricing",
  "Support for urgent, bulk, and repeat jobs",
  "Coverage across Lucknow, Delhi, UP, and NCR",
  "Design + print + finishing guidance in one place",
];

const MACHINE_IMAGE_ROWS = [
  {
    id: "eco-solvent-machine",
    label: "Eco Solvent Print",
    imgSrc: "/images/printing/eco-solvent-print.jpg",
    imgAlt: "Eco solvent printing sample for signage and branding",
    title: "Eco Solvent Printing for Outdoor Branding",
    text: "Eco solvent output is useful for outdoor promotions, long campaign banners, and storefront communication where fading resistance matters. We help businesses choose media and finish based on location and usage.",
    points: [
      "Best for long-duration display branding",
      "Suitable for shop fronts and event backdrops",
      "Practical for local campaign rollouts in Lucknow and Kanpur",
    ],
  },
  {
    id: "uv-printing-machine",
    label: "UV Print Services",
    imgSrc: "/images/printing/uv-printing-service.jpg",
    imgAlt: "UV print support for business branding and display requirements",
    title: "UV Printing Service Planning for Product and Display Work",
    text: "If you need UV printing in Lucknow, we help you choose the right material, finalize quantity, and lock a realistic timeline so your final output is ready for actual use, not just sample display.",
    points: [
      "Useful for premium-looking display communication",
      "Supports campaign-led retail and office branding",
      "Prepared with clear quote and production scheduling",
    ],
  },
  {
    id: "print-shop-floor",
    label: "Print Shop Setup",
    imgSrc: "/images/printing/print-shop-setup.jpg",
    imgAlt: "Print shop setup for local printing and plotting orders",
    title: "Print Shop Setup for Daily and Bulk Orders",
    text: "Our shop setup supports repeat print demand from local businesses, institutions, and agencies. From single urgent jobs to recurring monthly requirements, we provide responsive order handling.",
    points: [
      "Daily production support for local business demand",
      "Suitable for both urgent and planned jobs",
      "Order coordination through WhatsApp for faster turnaround",
    ],
  },
  {
    id: "banner-production",
    label: "Banner Production",
    imgSrc: "/images/printing/banner-print-production.jpg",
    imgAlt: "Banner and signage print production workflow",
    title: "Banner and Signage Production for Local Marketing",
    text: "For openings, festive campaigns, and city-level promotions, banner production quality directly affects visibility. We help finalize print size, readability, and mounting finish for cleaner deployment.",
    points: [
      "Flex and signage output for campaign performance",
      "Readable design support for on-road visibility",
      "Delivery planning for Lucknow, Kanpur, and nearby areas",
    ],
  },
  {
    id: "prepress-workstation",
    label: "Prepress and File Checks",
    imgSrc: "/images/printing/prepress-workstation.jpg",
    imgAlt: "Prepress workstation for artwork, sizing and print file checks",
    title: "Prepress Workflow for File Accuracy and Reprint Reduction",
    text: "Strong prepress handling reduces file errors and avoids expensive reprints. Before production, we verify dimensions, scale, visual hierarchy, and print readiness based on selected material.",
    points: [
      "Dimension checks before final print",
      "Artwork cleanup support for better output",
      "Helps reduce waste and repeated production",
    ],
  },
];

const EXTERNAL_MACHINE_ROWS = [
  {
    id: "external-large-format-printer",
    label: "External Large-Format Reference",
    imgSrc: "/images/printing/external-large-format-printer.jpg",
    imgAlt: "External large-format printer reference image",
    title: "Large-Format Printer Reference for Banner and Plot Work",
    text: "This outside reference image gives a clear idea of how large-format printing looks in practice for posters, promotional graphics, and business display material.",
    points: [
      "Supports high-width campaign graphics",
      "Useful for commercial banners and posters",
      "Good fit for Lucknow and Kanpur retail marketing needs",
    ],
  },
  {
    id: "external-plotter-printer",
    label: "External Plotter Reference",
    imgSrc: "/images/printing/external-plotter-printer.jpg",
    imgAlt: "External plotter printer reference image",
    title: "Plotter Printer Reference for Technical and Display Output",
    text: "Plotter hardware reference visuals are useful for clients ordering CAD plotting, precise line output, and larger technical sheet formats where print clarity is critical.",
    points: [
      "Relevant for CAD and blueprint plotting",
      "Suitable for architects and engineering teams",
      "Helps explain technical print capability before order confirmation",
    ],
  },
  {
    id: "external-vinyl-cutter",
    label: "External Vinyl Cutter Reference",
    imgSrc: "/images/printing/external-vinyl-cutter.jpg",
    imgAlt: "External vinyl cutter machine reference image",
    title: "Vinyl Cutter Reference for Sticker and Lettering Jobs",
    text: "Vinyl cutter reference visuals help businesses plan logo cuts, glass branding, directional text, and shaped sticker production for shops, offices, and events.",
    points: [
      "Ideal for clean logo and letter cut jobs",
      "Supports glass, wall, and panel branding workflows",
      "Useful for repeat branding orders with standard dimensions",
    ],
  },
  {
    id: "external-printing-press",
    label: "External Printing Press Reference",
    imgSrc: "/images/printing/external-printing-press.jpg",
    imgAlt: "External printing press machine reference image",
    title: "Printing Press Reference for Production Work",
    text: "This printing press reference shows a real production setup and helps customers understand how bulk jobs are handled with consistent output.",
    points: [
      "Helps explain industrial print workflow",
      "Builds trust for larger batch orders",
      "Adds visual context for production-quality expectations",
    ],
  },
];

const LOCAL_SEO_BLOCKS = [
  {
    cmsSlot: 1,
    title: "Printing Services in Lucknow for Shops and Startups",
    text: "If you are searching for dependable printing services in Lucknow, Terra Enterprises supports small shops, startup founders, coaching centers, cafes, clinics, and local brands with practical production timelines and consistent print quality.",
  },
  {
    cmsSlot: 2,
    title: "Flex Printing in Kanpur with Custom Size Support",
    text: "For businesses that need flex printing in Kanpur, we produce promotional flex banners in custom sizes for shop launches, political campaigns, festive offers, and retail discount communication with durable finishing options.",
  },
  {
    cmsSlot: 3,
    title: "Eco Solvent Printing for Long-Term Outdoor Usage",
    text: "Eco solvent printing is ideal when you need stronger outdoor durability. We provide eco solvent print outputs for signboards, storefront branding, event backdrops, and wall displays where weather resistance matters.",
  },
  {
    cmsSlot: 4,
    title: "Vinyl Printing and Installation-Ready Branding",
    text: "Our vinyl printing workflows are designed for practical brand execution. From glass branding stickers to indoor display graphics, we support print-ready production that works for offices, salons, and showrooms.",
  },
  {
    cmsSlot: 5,
    title: "Radium Signage for Night Visibility",
    text: "Radium and reflective signage is useful for hospitals, schools, factories, and transport hubs. We prepare reflective solutions for directional signage, warning symbols, and night-visibility safety boards.",
  },
  {
    cmsSlot: 6,
    title: "CAD Plotting in Lucknow for Architects and Engineers",
    text: "Architects, civil engineers, and students can order CAD plotting in Lucknow with clear line quality and practical turnaround. We support A0, A1, A2, and custom sheet formats based on technical requirement.",
  },
  {
    cmsSlot: 7,
    title: "Sunboard Branding Panels for Retail Stores",
    text: "Sunboard print and mounting support is available for product promotions, menu boards, temporary exhibition stalls, and retail in-store communication where lightweight branding is required.",
  },
  {
    cmsSlot: 8,
    title: "Custom Print Packages for New Business Launches",
    text: "If you are opening a new store in Lucknow or Kanpur, we can combine banners, stickers, display boards, and launch promotion materials into one custom print package tailored to your budget.",
  },
  {
    cmsSlot: 9,
    title: "Fast Print Coordination over WhatsApp",
    text: "To reduce delays, we accept requirements directly on WhatsApp. You can share size, quantity, city, artwork, and deadline. Our team responds with quotation and production timeline for faster approval.",
  },
  {
    cmsSlot: 10,
    title: "Nearby Area Support Beyond Lucknow and Kanpur",
    text: "We also support nearby areas including Unnao, Barabanki, Sitapur, and adjoining zones where businesses need reliable print partners for regular banner, sticker, and signage requirements.",
  },
  {
    cmsSlot: 11,
    title: "Affordable Branding for Local Market Campaigns",
    text: "Street-level campaigns and local market visibility need practical print execution. We help with offer banners, directional boards, standee graphics, and campaign panels that are cost-aware and useful.",
  },
  {
    cmsSlot: 12,
    title: "Print Quality Checks before Dispatch",
    text: "Every production run includes basic output checks for alignment, color consistency, and readability so your final material is usable in real business environments and not just acceptable in preview.",
  },
  {
    cmsSlot: 13,
    title: "Signboard and Frontage Branding for Shops",
    text: "Shop owners looking for clean frontage branding can order flex, vinyl, and board applications for storefront visibility, lane signage, and entry area branding that improves local discoverability.",
  },
  {
    cmsSlot: 14,
    title: "Event Printing for Exhibitions and Seminars",
    text: "Events need coordinated print assets such as gate banners, backdrop panels, entry directions, and sponsor branding. We support event managers and institutions with planned batch printing.",
  },
  {
    cmsSlot: 15,
    title: "Institutional Printing for Schools and Coaching Centers",
    text: "Schools and coaching institutes often require notice graphics, directional signage, and promotional display print materials. We provide repeatable workflows for routine institutional print usage.",
  },
  {
    cmsSlot: 16,
    title: "Corporate Office Branding in Uttar Pradesh",
    text: "Corporate and branch offices can use our service for reception branding, corridor signage, display communication, and campaign rollouts where timely execution and quality consistency are important.",
  },
  {
    cmsSlot: 17,
    title: "Retail Festival Campaign Print Production",
    text: "During festive seasons and sales windows, we help retailers scale campaign outputs quickly with counter cards, hanging prints, storefront graphics, and local promotion banners.",
  },
  {
    cmsSlot: 18,
    title: "Print and Plot Partner for Agencies",
    text: "Design and marketing agencies can use Terra Enterprises as a print execution partner for local campaign delivery in Lucknow and Kanpur, with support for custom materials and variable quantities.",
  },
  {
    cmsSlot: 19,
    title: "Transparent Quotations and Practical Timelines",
    text: "Before confirming an order, we share practical estimates based on size, media type, finishing, and quantity. This helps businesses plan budgets and avoid last-minute confusion.",
  },
  {
    cmsSlot: 20,
    title: "Bulk Printing for Multi-Location Requirements",
    text: "When your campaign spans multiple branches, we can organize bulk outputs with grouped specifications for each location so your teams get synchronized materials without repeated follow-up.",
  },
];

export default async function PrintingServicesPage() {
  const faqRecord = await fetchWebsiteSection({ siteKey: "aheadterra", pageKey: "printing-services", sectionKey: PRINTING_DETAIL_TEXT });
  const faqItems = mergePrintingFaq(FAQ_ITEMS, faqRecord);
  return (
    <main className="home-main at-landing-shell" style={{ margin: "16px auto", padding: "0 8px" }}>
      <section data-cms-section="hero" className="at-landing-banner" style={{ marginBottom: 14 }}>
        <p data-cms-point-id="hero-kicker" className="at-landing-banner-kicker">AheadTerra Landing</p>
        <h1 data-cms-field="title" className="at-landing-banner-title">Printing and Plotting Services!</h1>
        <p data-cms-field="subtitle" className="at-landing-banner-text">
          Complete design, print, and plot support for Lucknow, Delhi, UP and NCR: flex, eco solvent, vinyl, radium, sunboard and custom branding jobs under Terra Enterprises.
        </p>
        <div className="at-landing-banner-actions">
          <a data-cms-field="cta-href" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-primary">
            Start Now
          </a>
          <a data-cms-link-id="hero-explore" href="/services" className="at-cta-btn at-cta-secondary">
            Explore More
          </a>
        </div>
      </section>

      <div className="home-container" style={{ flexDirection: "column", padding: 0, maxWidth: "100%" }}>
        <HomeRow
          id="printing-services-menu"
          cmsInventory
          cmsSection="about"
          label="Services Menu"
          imgSrc="/images/Terra2.png"
          imgAlt="Terra Enterprises services overview"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 data-cms-field="title" style={{ margin: "0 0 8px", color: "#0f172a" }}>Printing Services Navigation</h2>
          <p data-cms-field="subtitle" style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.6 }}>
            Jump directly to any section: services list, custom workflow, contact details, and FAQ.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a data-cms-link-id="menu-quote" href="#fast-quote-printing" className="at-chip-link">Get Quote Fast</a>
            <a data-cms-link-id="menu-services" href="#printing-services-list" className="at-chip-link">Printing Services</a>
            <a data-cms-link-id="menu-shop" href="#local-print-shop" className="at-chip-link">Local Shop and Coverage</a>
            <a data-cms-link-id="menu-coverage" href="#local-seo-coverage" className="at-chip-link">Lucknow and Kanpur SEO Content</a>
            <a data-cms-link-id="menu-machines" href="#machine-image-seo" className="at-chip-link">Machine Images and SEO</a>
            <a data-cms-link-id="menu-gallery" href="#external-machine-gallery" className="at-chip-link">External Machine Gallery</a>
            <a data-cms-link-id="menu-workflow" href="#custom-branding-flow" className="at-chip-link">Custom Branding Flow</a>
            <a data-cms-link-id="menu-contact" href="#contact-terra-print" className="at-chip-link">Contact and Address</a>
            <a data-cms-link-id="menu-faq" href="#printing-faq" className="at-chip-link">FAQ</a>
          </div>
        </HomeRow>

        <HomeRow
          id="fast-quote-printing"
          cmsInventory
          label="Get Quote Fast"
          imgSrc="/images/printing/print-shop-setup.jpg"
          imgAlt="Quick printing quote support by Terra Enterprises"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Need Printing Work Urgently? Call or WhatsApp Now</h2>
          <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.62 }}>
            For urgent print jobs, the fastest way is direct call or WhatsApp. Share your requirement in one message and we will reply with a practical quote and timeline.
          </p>
          <ul style={{ margin: "0 0 10px", paddingLeft: 18, color: "#1f2a44", lineHeight: 1.6 }}>
            {FAST_QUOTE_CHECKLIST.map((item) => (
              <li key={item} data-cms-point-id={`quote:${item}`}>{item}</li>
            ))}
          </ul>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a data-cms-link-id="quote-call" href="tel:+919336254564" className="at-cta-btn at-cta-primary">Call: +91 9336254564</a>
            <a data-cms-link-id="quote-whatsapp" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-whatsapp">WhatsApp Quote</a>
          </div>
        </HomeRow>

        <HomeRow
          id="why-terra-print"
          cmsInventory
          label="Why Businesses Call Terra"
          imgSrc="/images/printing/banner-print-production.jpg"
          imgAlt="Why local businesses choose Terra Enterprises for printing"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Why Businesses Choose Terra Enterprises</h2>
          <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.62 }}>
            People usually call us when they need dependable delivery, clear communication, and no confusion on pricing.
            We keep the process simple from quote to final print.
          </p>
          <ul style={{ margin: "0 0 10px", paddingLeft: 18, color: "#1f2a44", lineHeight: 1.6 }}>
            {WHY_CALL_US_POINTS.map((point) => (
              <li key={point} data-cms-point-id={`why:${point}`}>{point}</li>
            ))}
          </ul>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a data-cms-link-id="why-call" href="tel:+919336254564" className="at-cta-btn at-cta-primary">Talk to Us Now</a>
            <a data-cms-link-id="why-whatsapp" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-whatsapp">Send Requirement on WhatsApp</a>
          </div>
        </HomeRow>

        <HomeRow
          id="local-print-shop"
          cmsInventory
          label="Local Print Shop"
          imgSrc="/images/shop.jpeg"
          imgAlt="Terra Enterprises printing shop setup for local printing and plotting orders"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Printing Shop Setup for Lucknow, Kanpur and Nearby Orders</h2>
          <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.6 }}>
            We have an active on-ground print shop setup for regular print and plot production. Businesses, contractors, architects, and local stores can place
            orders for daily printing, urgent branding material, and scheduled bulk jobs with practical turnaround.
          </p>
          <p data-cms-point-id="shop-reference-description" style={{ margin: "0 0 12px", color: "#1f2a44", lineHeight: 1.6 }}>
            Along with your real shop image, we have added one outside print-industry reference image so visitors can see the style and scale of work at a glance.
            It helps them understand what to expect before they contact you.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 10, marginBottom: 12 }}>
            <figure data-cms-section="ps-shop-primary-image" style={{ margin: 0, border: "1px solid #d9e2ec", borderRadius: 12, overflow: "hidden", background: "#f8fbff" }}>
              <img
                data-cms-field="image"
                src="/images/shop.jpeg"
                alt="Terra Enterprises local print shop in Lucknow"
                loading="lazy"
                decoding="async"
                style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }}
              />
              <figcaption style={{ padding: "8px 10px", color: "#1f2a44", fontSize: 13 }}>
                Your real shop setup for local customer orders.
              </figcaption>
            </figure>
            <figure data-cms-section="ps-shop-reference-image" style={{ margin: 0, border: "1px solid #d9e2ec", borderRadius: 12, overflow: "hidden", background: "#f8fbff" }}>
              <img
                data-cms-field="image"
                src="/images/printing/external-large-format-printer.jpg"
                alt="External large-format printing reference image"
                loading="lazy"
                decoding="async"
                style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }}
              />
              <figcaption style={{ padding: "8px 10px", color: "#1f2a44", fontSize: 13 }}>
                External reference image for large-format print production.
              </figcaption>
            </figure>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            <article style={{ border: "1px solid #d9e2ec", borderRadius: 12, padding: 10, background: "#f8fbff" }}>
              <h3 data-cms-point-id="shop-areas-title" style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>Primary service areas</h3>
              <p data-cms-point-id="shop-areas-text" style={{ margin: 0, color: "#1f2a44", lineHeight: 1.55 }}>
                Lucknow, Kanpur, Unnao, Barabanki, Sitapur, Palika Bazar Kapoorthala (Lucknow), Delhi, Noida, Ghaziabad, Gurugram and nearby NCR belts.
              </p>
            </article>
            <article style={{ border: "1px solid #d9e2ec", borderRadius: 12, padding: 10, background: "#f8fbff" }}>
              <h3 data-cms-point-id="shop-best-title" style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>Best for</h3>
              <p data-cms-point-id="shop-best-text" style={{ margin: 0, color: "#1f2a44", lineHeight: 1.55 }}>
                Shop boards, flex banners, eco vinyl on sunboard, event branding, CAD plotting, and fast replacement prints.
              </p>
            </article>
            <article style={{ border: "1px solid #d9e2ec", borderRadius: 12, padding: 10, background: "#f8fbff" }}>
              <h3 data-cms-point-id="shop-order-title" style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>Order process</h3>
              <p data-cms-point-id="shop-order-text" style={{ margin: 0, color: "#1f2a44", lineHeight: 1.55 }}>
                Share size, quantity, file, and city on WhatsApp to get quote, timeline, and dispatch details.
              </p>
            </article>
          </div>
        </HomeRow>

        <HomeRow
          id="printing-services-list"
          cmsInventory
          label="Printing and Plotting"
          imgSrc="/images/sunboard.jpeg"
          imgAlt="Eco vinyl print on sun board sample for signage and branding"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Complete Printing and Plotting Solutions</h2>
          <p style={{ margin: "0 0 12px", color: "#1f2a44", lineHeight: 1.6 }}>
            We handle day-to-day commercial print work and custom branding requirements for businesses, events, and retail stores.
            If you need dependable quality and fast updates, this page explains what we can deliver.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
            {SERVICE_LIST.map((service) => (
              <article
                key={service.title}
                style={{
                  border: "1px solid #d9e2ec",
                  borderRadius: 12,
                  padding: 10,
                  background: "#f8fbff",
                }}
              >
                <h3 data-cms-point-id={`service-title:${service.title}`} style={{ margin: "0 0 8px", color: "#0d366e", fontSize: 18 }}>{service.title}</h3>
                <ul style={{ margin: 0, paddingLeft: 18, color: "#1f2a44", lineHeight: 1.6 }}>
                  {service.points.map((point) => (
                    <li key={point} data-cms-point-id={`service:${service.title}:${point}`}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="local-seo-coverage"
          cmsInventory
          label="Local SEO Coverage"
          imgSrc="/images/Terra2.jpeg"
          imgAlt="Local printing and plotting SEO coverage for Lucknow and Kanpur"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Printing and Plotting in Lucknow, Kanpur and Nearby Areas</h2>
          <p style={{ margin: "0 0 12px", color: "#1f2a44", lineHeight: 1.65 }}>
            We have shared detailed service information so you can quickly check what we print, where we deliver, and how soon we can start.
            If you need print or plotting work in Lucknow, Kanpur, or nearby Uttar Pradesh areas, this section will help you decide quickly.
          </p>
          <div data-cms-section="ps-local-coverage-cards" style={{ display: "grid", gap: 10 }}>
            {LOCAL_SEO_BLOCKS.map((block) => (
              <article key={block.cmsSlot} data-cms-item-slot={block.cmsSlot} style={{ border: "1px solid #d9e2ec", borderRadius: 12, padding: 12, background: "#f8fbff" }}>
                <h3 data-cms-field="card-title" style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 17 }}>{block.title}</h3>
                <p data-cms-field="card-text" style={{ margin: 0, color: "#1f2a44", lineHeight: 1.62 }}>{block.text}</p>
              </article>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="machine-image-seo"
          cmsInventory
          label="Machine Images and SEO"
          imgSrc="/images/printing/eco-solvent-print.jpg"
          imgAlt="Printing machine and media showcase for SEO"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Free-Source and In-House Printing Visuals</h2>
          <p style={{ margin: "0 0 12px", color: "#1f2a44", lineHeight: 1.65 }}>
            We use a mix of in-house and open-source visuals to show eco solvent work, UV print support, prepress checks, and banner production.
            This makes it easier to understand our process before placing an order.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a data-cms-link-id="machines-eco" href="#eco-solvent-machine" className="at-chip-link">Eco Solvent</a>
            <a data-cms-link-id="machines-uv" href="#uv-printing-machine" className="at-chip-link">UV Printing</a>
            <a data-cms-link-id="machines-shop" href="#print-shop-floor" className="at-chip-link">Print Shop Setup</a>
            <a data-cms-link-id="machines-banner" href="#banner-production" className="at-chip-link">Banner Production</a>
            <a data-cms-link-id="machines-prepress" href="#prepress-workstation" className="at-chip-link">Prepress Workflow</a>
            <a data-cms-link-id="machines-gallery" href="#external-machine-gallery" className="at-chip-link">External Gallery</a>
          </div>
        </HomeRow>

        <HomeRow
          id="external-machine-gallery"
          cmsInventory
          label="External Machine Gallery"
          imgSrc="/images/printing/external-large-format-printer.jpg"
          imgAlt="Externally sourced machine gallery for printing references"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>External Machine and Print Reference Images</h2>
          <p style={{ margin: "0 0 12px", color: "#1f2a44", lineHeight: 1.65 }}>
            This gallery includes outside reference images for large-format printing, plotter work, vinyl cutting, and printing press setups.
            It gives visitors a clearer visual idea of the type of print work we handle.
          </p>
          <p data-cms-mixed-id="credits" data-cms-mixed-shape="text,strong,text" style={{ margin: 0, color: "#1f2a44", lineHeight: 1.65 }}>
            Attribution details are stored in <strong data-cms-detail-id="credits-path">/images/printing/external-image-credits.json</strong>.
          </p>
        </HomeRow>

        {EXTERNAL_MACHINE_ROWS.map((row) => (
          <HomeRow
            key={row.id}
            id={row.id}
            cmsInventory
            label={row.label}
            imgSrc={row.imgSrc}
            imgAlt={row.imgAlt}
            imgStyle={{ objectFit: "cover" }}
            leftColWidth={320}
          >
            <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>{row.title}</h2>
            <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.62 }}>{row.text}</p>
            <ul style={{ margin: 0, paddingLeft: 18, color: "#1f2a44", lineHeight: 1.62 }}>
              {row.points.map((point) => (
                <li key={point} data-cms-point-id={`machine:${row.id}:${point}`}>{point}</li>
              ))}
            </ul>
          </HomeRow>
        ))}

        {MACHINE_IMAGE_ROWS.map((row) => (
          <HomeRow
            key={row.id}
            id={row.id}
            cmsInventory
            label={row.label}
            imgSrc={row.imgSrc}
            imgAlt={row.imgAlt}
            imgStyle={{ objectFit: "cover" }}
            leftColWidth={320}
          >
            <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>{row.title}</h2>
            <p style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.62 }}>{row.text}</p>
            <ul style={{ margin: 0, paddingLeft: 18, color: "#1f2a44", lineHeight: 1.62 }}>
              {row.points.map((point) => (
                <li key={point} data-cms-point-id={`machine:${row.id}:${point}`}>{point}</li>
              ))}
            </ul>
          </HomeRow>
        ))}

        <HomeRow
          id="custom-branding-flow"
          cmsInventory
          label="Custom Workflow"
          imgSrc="/images/Himanshu-Tiwari1.jpg"
          imgAlt="Custom printing order workflow"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>How Custom Printing Orders Work</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            {[
              "Share your requirement: size, quantity, material, and use case.",
              "Receive quote options based on print type and finishing.",
              "Approve artwork and print-ready file setup.",
              "Production starts with quality checks before dispatch.",
            ].map((step, index) => (
              <p key={step} data-cms-mixed-id={`workflow-${index + 1}`} data-cms-mixed-shape="strong,text" style={{ margin: 0, color: "#1f2a44", lineHeight: 1.6 }}>
                <strong data-cms-inventory-control="workflow-step-number">{index + 1}.</strong> {step}
              </p>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="contact-terra-print"
          cmsInventory
          label="Contact Terra Enterprises"
          imgSrc="/images/Terra2.png"
          imgAlt="Terra Enterprises contact and address"
          imgStyle={{ objectFit: "contain" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 8px", color: "#7c2d12" }}>Contact and Address</h2>
          <p data-cms-mixed-id="contact-details" data-cms-mixed-shape="text,strong,br,text,strong,br,text,a,br,text,a,br,text,strong,br,text,strong" style={{ margin: "0 0 8px", color: "#1f2a44", lineHeight: 1.6 }}>
            Business Name: <strong data-cms-detail-id="contact-business">Terra Enterprises</strong>
            <br />
            Contact Person: <strong data-cms-detail-id="contact-person">Himanshu Tiwari</strong>
            <br />
            Phone: <a data-cms-link-id="contact-phone" href="tel:+919336254564">+91 9336254564</a>
            <br />
            Email: <a data-cms-link-id="contact-email" href="mailto:himanshu@aheadterra.com">himanshu@aheadterra.com</a>
            <br />
            Address: <strong data-cms-detail-id="contact-address">Lucknow, Uttar Pradesh, India</strong>
            <br />
            GSTIN: <strong data-cms-detail-id="contact-gstin">09AIIPT4568L2ZC</strong>
          </p>
          <p data-cms-point-id="contact-description" style={{ margin: "0 0 10px", color: "#1f2a44", lineHeight: 1.6 }}>
            Need design, print, or plotting work in Lucknow, Delhi, UP, or NCR? Call or WhatsApp us directly and share your size, quantity, and location.
            We reply with a practical quote and timeline in plain language.
          </p>
          <article
            style={{
              margin: "0 0 10px",
              border: "1px solid #d9e2ec",
              borderRadius: 12,
              padding: 12,
              background: "#f8fbff",
              color: "#1f2a44",
              lineHeight: 1.65,
            }}
          >
            <h3 data-cms-point-id="contact-card-title" style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 18 }}>Terra Enterprises</h3>
            <p style={{ margin: "0 0 8px" }}><strong data-cms-detail-id="contact-hindi-heading">100% कंप्यूटराइज्ड स्टिकर कटिंग और पेस्टिंग</strong></p>
            <p style={{ margin: "0 0 6px" }}><strong data-cms-detail-id="contact-hindi-services">हमारी सर्विसेज़:</strong></p>
            <ul style={{ margin: "0 0 8px", paddingLeft: 18 }}>
              <li data-cms-point-id="contact-service-vehicles">ट्रक, बस, कार, बाइक और स्कूटी की रेडियम डिज़ाइनिंग</li>
              <li data-cms-point-id="contact-service-signage">साइनबोर्ड, कांच और अन्य दरवाज़ों (Doors) की ब्रांडिंग</li>
              <li data-cms-point-id="contact-service-stickers">लैपटॉप, हेलमेट और कस्टमाइज़्ड स्टिकर्स</li>
              <li data-cms-point-id="contact-service-wall-art">वॉल आर्ट और नेमप्लेट</li>
            </ul>
            <p data-cms-mixed-id="contact-hindi-address" data-cms-mixed-shape="strong,text" style={{ margin: "0 0 4px" }}><strong data-cms-detail-id="contact-hindi-address-label">पता:</strong> बंशीधर फ्यूल्स के पास, सीतापुर रोड, चांदपुर खानीपुर, लखनऊ - 226203</p>
            <p data-cms-mixed-id="contact-hindi-phone" data-cms-mixed-shape="strong,a" style={{ margin: "0 0 4px" }}>
              <strong data-cms-detail-id="contact-hindi-phone-label">संपर्क करें:</strong> <a data-cms-link-id="contact-hindi-phone" href="tel:+919336254564">9336254564</a>
            </p>
            <p data-cms-mixed-id="contact-hindi-site" data-cms-mixed-shape="strong,a" style={{ margin: "0 0 4px" }}>
              <strong data-cms-detail-id="contact-hindi-site-label">विजिट करें:</strong> <a data-cms-link-id="contact-hindi-site" href="https://www.aheadterra.com" target="_blank" rel="noopener noreferrer">www.aheadterra.com</a>
            </p>
            <p data-cms-mixed-id="contact-social" data-cms-mixed-shape="strong,text" style={{ margin: 0 }}><strong data-cms-detail-id="contact-social-label">Like &amp; Follow us:</strong> Facebook | Instagram (@aheadterra)</p>
          </article>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a data-cms-link-id="contact-call" href="tel:+919336254564" className="at-cta-btn at-cta-primary">
              Call Now
            </a>
            <a data-cms-link-id="contact-whatsapp" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-whatsapp">
              Chat on WhatsApp
            </a>
            <a data-cms-link-id="contact-site" href="https://www.aheadterra.com" target="_blank" rel="noopener noreferrer" className="at-cta-btn at-cta-secondary">
              Visit Website
            </a>
          </div>
          <div style={{ marginTop: 10 }}>
            <PrintingAdvanceSelector />
          </div>
        </HomeRow>

        <HomeRow
          id="printing-faq"
          cmsInventory
          label="FAQ"
          imgSrc="/images/wiki/career-office-workspace-flickr.jpg"
          imgAlt="Printing services frequently asked questions"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ margin: "0 0 10px", color: "#0f172a" }}>Printing Services FAQ</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {faqItems.map((item) => (
              <article key={item.q} style={{ border: "1px solid #e3ebf7", borderRadius: 10, padding: 10, background: "#f8fbff" }}>
                <h3 data-cms-detail-id={`faq-question:${item.sourceQuestion || item.q}`} style={{ margin: "0 0 6px", color: "#0d366e", fontSize: 16 }}>{item.q}</h3>
                <p data-cms-detail-id={`faq-answer:${item.sourceQuestion || item.q}`} style={{ margin: 0, color: "#1f2a44", lineHeight: 1.6 }}>{item.a}</p>
              </article>
            ))}
          </div>
        </HomeRow>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeCmsJsonLd({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": `${SITE_URL}#webpage`,
                url: SITE_URL,
                name: "Printing, Plotting, Flex, Eco Solvent and Vinyl Services | Terra Enterprises",
                description:
                  "Professional printing and plotting services including flex, eco solvent, vinyl, and custom branding support.",
              },
              {
                "@type": "ProfessionalService",
                "@id": `${SITE_URL}#service`,
                name: "Terra Enterprises Printing and Plotting Services",
                url: SITE_URL,
                priceRange: "$$",
                openingHoursSpecification: [
                  {
                    "@type": "OpeningHoursSpecification",
                    dayOfWeek: [
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                      "Saturday",
                      "Sunday",
                    ],
                    opens: "09:00",
                    closes: "21:00",
                  },
                ],
                areaServed: [
                  { "@type": "City", name: "Lucknow" },
                  { "@type": "Place", name: "Palika Bazar Kapoorthala, Lucknow" },
                  { "@type": "City", name: "Kanpur" },
                  { "@type": "City", name: "Delhi" },
                  { "@type": "City", name: "Noida" },
                  { "@type": "City", name: "Greater Noida" },
                  { "@type": "City", name: "Ghaziabad" },
                  { "@type": "City", name: "Gurugram" },
                  { "@type": "City", name: "Unnao" },
                  { "@type": "City", name: "Barabanki" },
                  { "@type": "State", name: "Uttar Pradesh" },
                  { "@type": "AdministrativeArea", name: "NCR" },
                ],
                serviceType: [
                  "Printing Services",
                  "Plotting Services",
                  "Flex Printing",
                  "Radium and Reflective Signage",
                  "Eco Solvent Printing",
                  "Vinyl Printing",
                  "Sunboard Printing",
                  "Custom Branding",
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
                hasOfferCatalog: {
                  "@type": "OfferCatalog",
                  name: "Printing and Plotting Services",
                  itemListElement: [
                    { "@type": "Offer", itemOffered: { "@type": "Service", name: "Flex Banner Printing" } },
                    { "@type": "Offer", itemOffered: { "@type": "Service", name: "Eco Solvent Printing" } },
                    { "@type": "Offer", itemOffered: { "@type": "Service", name: "Vinyl Printing and Cutting" } },
                    { "@type": "Offer", itemOffered: { "@type": "Service", name: "Radium Sticker Design" } },
                    { "@type": "Offer", itemOffered: { "@type": "Service", name: "CAD Plotting" } },
                  ],
                },
              },
              {
                "@type": "FAQPage",
                mainEntity: faqItems.map((item) => ({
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
