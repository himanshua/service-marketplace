import { HomeRow } from "../components/HomeRow";

export const metadata = {
  title: "AheadTerra Refund Policy",
  description:
    "AheadTerra refund policy for card and PayPal payments, including timelines, eligibility, and Diners Club support guidance.",
  keywords: [
    "aheadterra refund policy",
    "card payment refund policy",
    "paypal refund policy aheadterra",
    "diners club refund policy",
    "consultation refund terms",
  ],
};

export const dynamic = "force-dynamic";

export default function RefundPolicyPage() {
  const lastUpdated = new Date().toLocaleString("en-GB", {
    timeZone: "GMT",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <main data-cms-section="hero" className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow
          id="refund-policy-main"
          imgSrc="/images/Himanshu-Tiwari.png"
          imgAlt="AheadTerra refund policy"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ color: "#1f2a44", lineHeight: 1.65, maxWidth: 900 }}>
            <h1 data-cms-field="title" style={{ fontSize: "2rem", marginBottom: 16 }}>AheadTerra Refund Policy</h1>
            <p data-cms-field="subtitle" style={{ marginBottom: 18 }}>
              This refund policy applies to payments made on AheadTerra using card gateways and PayPal. I review
              every request fairly and aim to resolve valid refund requests quickly.
            </p>

            <div data-cms-section="content-cards" data-cms-repeatable="content-cards">
              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Eligible Refund Cases</h2>
                <ul style={{ paddingLeft: 22 }}>
                  <li>Duplicate charge for the same order reference</li>
                  <li>Payment captured but service not delivered within committed timeline</li>
                  <li>Technical failure that prevents access to purchased deliverable</li>
                </ul>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Non-Refundable Cases</h2>
                <ul style={{ paddingLeft: 22 }}>
                  <li>Change of mind after report delivery or consultation completion</li>
                  <li>Delayed response caused by missing or incorrect customer details</li>
                  <li>Subjective dissatisfaction without any delivery or quality issue</li>
                </ul>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Request Window</h2>
                <p>
                  Submit refund requests within 7 calendar days of payment using your payment reference and email
                  used at checkout.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Processing Timeline</h2>
                <p>
                  Once approved, refunds are initiated within 3 business days. Final credit timing depends on your
                  payment issuer or network, including Visa, Mastercard, Amex, RuPay, and Diners Club.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Contact for Refunds</h2>
                <p>
                  Email
                  {" "}
                  <a href="mailto:himanshu@aheadterra.com" style={{ color: "#0d47a1", fontWeight: 600 }}>
                    himanshu@aheadterra.com
                  </a>
                  {" "}
                  with subject line: Refund Request - [Order Ref].
                </p>
              </section>
            </div>

            <p style={{ fontStyle: "italic", color: "#4a6071", marginBottom: 8 }}>
              Last updated: {lastUpdated} GMT.
            </p>
            <p style={{ color: "#4a6071", fontSize: "0.95rem" }}>© 2026 AheadTerra. All rights reserved.</p>
          </div>
        </HomeRow>
      </div>
    </main>
  );
}
