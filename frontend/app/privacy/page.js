import { HomeRow } from "../components/HomeRow";

export const metadata = {
  title: "AheadTerra Privacy Policy",
  description:
    "AheadTerra privacy policy outlining data handling, security practices, and user rights for US and EU visitors.",
  keywords: [
    "aheadterra privacy policy",
    "data handling policy",
    "gdpr ccpa privacy rights",
    "user data protection",
    "privacy notice astrology services",
  ],
};

export const dynamic = "force-dynamic";

export default function PrivacyPolicyPage() {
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
          id="privacy-main"
          imgSrc="/images/Himanshu-Tiwari.png"
          imgAlt="AheadTerra privacy policy"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ color: "#1f2a44", lineHeight: 1.65, maxWidth: 900 }}>
            <h1 data-cms-field="title" style={{ fontSize: "2rem", marginBottom: 16 }}>AheadTerra Privacy Policy</h1>
            <p data-cms-field="subtitle" style={{ marginBottom: 18 }}>
              This privacy policy describes how I, Himanshu Tiwari operating AheadTerra, collect, use, and protect
              personal information provided by clients, students, and visitors. I operate AheadTerra solely, so the
              first-person framing remains consistent across all policy documents. These notices reflect the practices
              I uphold today, and I update them as my services evolve. By using AheadTerra services, you acknowledge
              and accept the commitments set out below.
            </p>

            <div data-cms-section="content-cards" data-cms-repeatable="content-cards">
              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Information I Collect</h2>
                <ul style={{ paddingLeft: 22 }}>
                  <li>Contact details you provide (name, email address, preferred communication channel)</li>
                  <li>Birth data and contextual notes shared for astrology, numerology, or tarot readings</li>
                  <li>Account credentials created on AheadTerra web applications</li>
                  <li>Analytics events gathered through Vercel Analytics and similar tools for site performance</li>
                </ul>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>How I Use Information</h2>
                <p>
                  I use personal data to deliver requested readings, maintain your AheadTerra account, notify you of
                  delivery timelines, and improve digital tools. I do not sell your data. Limited third-party
                  processors (such as Vercel and Dropbox) assist with hosting, analytics, and file delivery while
                  operating under contractual safeguards.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Your Rights</h2>
                <p>
                  I honor privacy rights for visitors in the United States and European Union. You may request access
                  to your data, ask for corrections or deletion, export your information, or opt out of certain
                  processing activities. California residents may submit “Do Not Sell or Share” requests. EU residents
                  may withdraw consent or object to processing where applicable.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Security & Retention</h2>
                <p>
                  Records are stored in encrypted databases with access restricted to me. Dropbox links are issued with
                  expiration timers and audited routinely. Data is retained only as long as necessary to complete your
                  consultation or maintain your account, after which it may be archived or removed.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Cookies & Analytics</h2>
                <p>
                  I currently use first-party cookies for session management and anonymous analytics tools to measure
                  site performance. A detailed cookie declaration will be added as I expand the product suite. You can
                  adjust browser settings to limit cookies if desired.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Contact</h2>
                <p>
                  For privacy inquiries, submit a request to
                  {" "}
                  <a href="mailto:himanshu@aheadterra.com" style={{ color: "#0d47a1", fontWeight: 600 }}>
                    himanshu@aheadterra.com
                  </a>
                  . Please indicate whether you are exercising GDPR rights, CCPA/CPRA rights, or a general inquiry.
                </p>
              </section>
            </div>
          </div>
        </HomeRow>
      </div>

      <p style={{ fontStyle: "italic", color: "#4a6071", marginBottom: 8 }}>
        Last updated: {lastUpdated} GMT.
      </p>
      <p style={{ color: "#4a6071", fontSize: "0.95rem" }}>
        © 2026 AheadTerra. All rights reserved.
      </p>
    </main>
  );
}
