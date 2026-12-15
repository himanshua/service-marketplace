import { HomeRow } from "../components/HomeRow";

export const metadata = {
  title: "AheadTerra Cancellation Policy",
  description:
    "AheadTerra cancellation policy for consultation bookings and prepaid services, including card and Diners Club transactions.",
  keywords: [
    "aheadterra cancellation policy",
    "consultation cancellation terms",
    "card payment cancellation",
    "diners club cancellation policy",
    "service booking cancellation",
  ],
};

export const dynamic = "force-dynamic";

export default function CancellationPolicyPage() {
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
          id="cancellation-policy-main"
          imgSrc="/images/Himanshu-Tiwari.png"
          imgAlt="AheadTerra cancellation policy"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ color: "#1f2a44", lineHeight: 1.65, maxWidth: 900 }}>
            <h1 data-cms-field="title" style={{ fontSize: "2rem", marginBottom: 16 }}>AheadTerra Cancellation Policy</h1>
            <p data-cms-field="subtitle" style={{ marginBottom: 18 }}>
              This policy explains when a consultation or prepaid service can be cancelled and how cancellation
              impacts payment status.
            </p>

            <div data-cms-section="content-cards" data-cms-repeatable="content-cards">
              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Customer-Initiated Cancellation</h2>
                <ul style={{ paddingLeft: 22 }}>
                  <li>Full cancellation available if requested before work starts</li>
                  <li>Partial cancellation may apply if research or drafting has started</li>
                  <li>No cancellation once final report/session has been delivered</li>
                </ul>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Provider-Initiated Cancellation</h2>
                <p>
                  If I am unable to deliver due to scheduling or technical issues, you may choose a full refund or
                  free reschedule at priority timing.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>How to Cancel</h2>
                <p>
                  Send cancellation requests to
                  {" "}
                  <a href="mailto:himanshu@aheadterra.com" style={{ color: "#0d47a1", fontWeight: 600 }}>
                    himanshu@aheadterra.com
                  </a>
                  {" "}
                  from your checkout email with order reference and reason.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Card Network Notes</h2>
                <p>
                  Card cancellations and reversals are processed through the acquiring bank and card networks, such
                  as Visa, Mastercard, Amex, RuPay, and Diners Club, and may reflect in your statement based on
                  issuer timelines.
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
