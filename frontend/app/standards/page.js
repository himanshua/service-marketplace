import { HomeRow } from "../components/HomeRow";

export const metadata = {
  title: "AheadTerra Standards, Terms & Privacy Policy",
  description:
    "AheadTerra standards page outlining published terms of service, privacy commitments aligned with US and EU expectations, and usage notes for astrology and numerology tools.",
  keywords: [
    "aheadterra standards",
    "terms and privacy policies",
    "service policy astrology platform",
    "compliance us eu privacy",
    "website usage standards",
  ],
};

export const dynamic = "force-dynamic";

export default function StandardsPage() {
  const lastUpdated = new Date().toLocaleString("en-GB", {
    timeZone: "GMT",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow
          id="standards-main"
          imgSrc="/images/Himanshu-Tiwari.png"
          imgAlt="AheadTerra standards and policies"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
      <div style={{ color: "#1f2a44", lineHeight: 1.65, maxWidth: 900 }}>
      <h1 style={{ fontSize: "2rem", marginBottom: 16 }}>AheadTerra Standards & Policies</h1>
      <p style={{ marginBottom: 18 }}>
        AheadTerra is a living archive and software lab led solely by Himanshu Tiwari. All services, learning
        modules, and experimental tools are delivered with the same care I use to research Jyotishavidya
        and psychic arts. I operate AheadTerra solely, so you will see consistent first-person wording across
        these policies. This page provides the latest status for my standards, terms, and privacy commitments.
      </p>
      <p style={{ marginBottom: 22 }}>
        For the full legal text, review the dedicated
        {" "}
        <a href="/terms" style={{ color: "#0d47a1", fontWeight: 600 }}>Terms & Conditions</a>
        {" "}
        and
        {" "}
        <a href="/privacy" style={{ color: "#0d47a1", fontWeight: 600 }}>Privacy Policy</a>
        {" "}
        pages while final documents are prepared.
      </p>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Terms of Service (2026 Refresh)</h2>
        <p>
          A full AheadTerra Terms of Service document is in progress for the 2026 publishing cycle. Until
          the final release, all consultations and digital tools are provided on a good-faith, educational
          basis. Clients and students agree to use the material responsibly, with the understanding that
          divination insights complement — not replace — professional, medical, financial, or legal advice.
        </p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Privacy Policy (US & EU Alignment)</h2>
        <p>
          AheadTerra respects your privacy. Formal policy language compliant with key US (CCPA/CPRA) and EU
          (GDPR) expectations is being finalized. Until the policy is published, any personal information
          shared through readings, email, or signup flows is handled directly by me, Himanshu Tiwari, and never
          sold to third parties. Data is retained only as long as required to deliver the requested service,
          after which it may be archived or deleted.
        </p>
        <p>
          I am preparing a dedicated Privacy Policy page to provide full legal text, clear disclosure of
          lawful bases for processing, and a detailed FAQ covering your rights — including access, deletion,
          correction, and opt-out of sale/sharing (for California residents). Updates will be posted here
          first before the standalone policy goes live.
        </p>
        <ul style={{ margin: "12px 0 0", paddingLeft: 22 }}>
          <li>Right to know what personal data is collected and how it is used</li>
          <li>Right to request correction, deletion, or export of your information</li>
          <li>Right to opt out of the sale or sharing of personal data (CCPA/CPRA)</li>
          <li>Right to withdraw consent or object to processing where applicable (GDPR)</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Data Security Practices</h2>
        <p>
          Client records, birth details, and contact information are stored in encrypted databases with
          access limited to me. Any files delivered through Dropbox or email are shared via expiring links and
          routinely audited. If you ever wish to remove your information, send a request to the contact below
          and I will process it promptly.
        </p>
        <p>
          Upcoming policy materials will also outline cookie practices, analytics tools in use, processor
          relationships, and mechanisms for submitting Data Subject Access Requests (DSAR) and Do Not Sell or
          Share requests.
        </p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Tool Experimentation & Beta Labels</h2>
        <p>
          Select web applications — including tarot, numerology, and decision-making helpers — are marked as
          in-progress betas. These tools may change without notice. Feedback is encouraged so experiences can
          improve prior to the formal Terms of Service launch.
        </p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Educational & Spiritual Use</h2>
        <p>
          AheadTerra content is intended for educational, spiritual, and contemplative purposes. Clients are
          responsible for their own decisions and are invited to consult licensed professionals for matters
          beyond the intended scope of divination and spiritual counsel.
        </p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Contact</h2>
        <p>
          Questions about standards, data handling, or policy updates can be sent to
          {" "}
          <a href="mailto:himanshu@aheadterra.com" style={{ color: "#0d47a1", fontWeight: 600 }}>
            himanshu@aheadterra.com
          </a>
           Updated documents will be posted on this page once finalized.
        </p>
      </section>

      <p style={{ fontStyle: "italic", color: "#4a6071", marginBottom: 8 }}>
        Last updated: {lastUpdated} GMT.
      </p>
      <p style={{ color: "#4a6071", fontSize: "0.95rem" }}>
        © 2026 AheadTerra. All rights reserved.
      </p>
      </div>
        </HomeRow>
      </div>
    </main>
  );
}
