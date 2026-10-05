import { RowShareMenu } from "./RowShareMenu";

const PAYPAL_CHECKOUT_URL = "https://www.paypal.com/ncp/payment/PLB-XCWP8MBR57QT?at_code=CANVA_STP_PLB";

const benefits = [
  "5 High-Converting Master Templates",
  "100% Editable in Free Canva",
  "Instant Access",
];

export default function RealtorTemplates() {
  return (
    <main className="at-landing-shell realtor-templates-page">
      <section className="at-landing-banner realtor-templates-hero" style={{ position: "relative" }}>
        <RowShareMenu
          url="https://aheadterra.com/realtor-templates"
          title="5 Premium Real Estate Canva Templates"
          description="Editable Canva templates for Just Listed, Sold, and Open House posts. Get instant access for $9."
          image="/images/promo-poster.jpg"
        />
        <p className="at-landing-banner-kicker">Real Estate Canva Templates</p>
        <h1 className="at-landing-banner-title">Stop Wasting Hours on Design.</h1>
        <p className="at-landing-banner-text">
          Get Premium Real Estate Canva Templates for Just Listed, Sold, and Open House.
        </p>
      </section>

      <section className="realtor-templates-content" aria-label="Real estate Canva template offer">
        <div className="realtor-templates-image-card">
          <img src="/images/promo-poster.jpg" alt="5 Premium Real Estate Templates" />
        </div>

        <div className="realtor-templates-offer-card">
          <p className="realtor-templates-eyebrow">A simple design toolkit for busy realtors</p>
          <h2>Beautiful listing graphics, ready when you are.</h2>
          <ul className="realtor-templates-benefits">
            {benefits.map((benefit) => (
              <li key={benefit}>
                <span aria-hidden="true">✅</span>
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <a
            className="at-cta-btn at-cta-primary realtor-templates-cta"
            href={PAYPAL_CHECKOUT_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Get Instant Access - Just $9
          </a>
          <a
            className="at-cta-btn at-cta-whatsapp realtor-templates-whatsapp"
            href="https://wa.me/919336254564?text=Hi%2C%20I%27m%20interested%20in%20the%20real%20estate%20Canva%20templates."
            target="_blank"
            rel="noopener noreferrer"
          >
            Questions? WhatsApp us
          </a>
          <p className="realtor-templates-trust">
            🔒 Secure checkout via PayPal. Instant template link after payment.
          </p>
        </div>
      </section>
    </main>
  );
}
