import { HomeRow } from "../components/HomeRow";

export const metadata = {
  title: "AheadTerra Terms & Conditions",
  description:
    "AheadTerra terms and conditions summarizing service expectations, user responsibilities, and legal notices for US-based clients.",
  keywords: [
    "aheadterra terms and conditions",
    "astrology service terms",
    "user responsibilities policy",
    "legal notices consultation services",
    "service agreement aheadterra",
  ],
};

export const dynamic = "force-dynamic";

export default function TermsPage() {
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
          id="terms-main"
          imgSrc="/images/Himanshu-Tiwari.png"
          imgAlt="AheadTerra terms and conditions"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
      <div style={{ color: "#1f2a44", lineHeight: 1.65, maxWidth: 900 }}>
      <h1 data-cms-field="title" style={{ fontSize: "2rem", marginBottom: 16 }}>AheadTerra Terms & Conditions</h1>
      <p data-cms-field="subtitle" style={{ marginBottom: 18 }}>
        These terms govern access to AheadTerra websites, applications, and consultation services. I, Himanshu
        Tiwari, operate AheadTerra solely, so I use first-person language for clarity. I update these
        conditions as my offerings grow. Continuing to use AheadTerra indicates your acceptance of the
        principles outlined below.
      </p>

      <div data-cms-section="content-cards" data-cms-repeatable="content-cards">
      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Service Overview</h2>
        <p>
          I provide educational astrology, numerology, tarot, and related guidance through AheadTerra. My
          insights are designed for contemplation and planning support, not as a substitute for licensed
          medical, legal, or financial advice.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Eligibility & Accounts</h2>
        <p>
          My services are intended for individuals aged 18 or older. You agree to provide accurate information
          when creating an account and to maintain the confidentiality of your login credentials. Unauthorized
          account sharing is not permitted.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Payment & Delivery</h2>
        <p>
          Consultations, digital goods, and subscriptions may require advance payment through platforms such as
          Fiverr or AheadTerra checkout flows. I communicate estimated delivery timelines at the time of order
          and may adjust them for custom research. Refund requests are evaluated on a case-by-case basis.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>User Responsibilities</h2>
        <ul style={{ paddingLeft: 22 }}>
          <li>Use AheadTerra content respectfully and for lawful purposes only</li>
          <li>Respect my intellectual property rights and do not redistribute paid materials without permission</li>
          <li>Ensure any shared birth data or third-party information is provided with appropriate consent</li>
          <li>Seek professional advice for medical, legal, or financial decisions beyond the scope of divination</li>
        </ul>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Limitation of Liability</h2>
        <p>
          AheadTerra content is delivered "as is" without warranties of accuracy or outcome. I am not liable for
          decisions made based on readings or software outputs. To the maximum extent permitted by law, my
          aggregated liability will not exceed the amount paid for the relevant service.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Governing Law & Disputes</h2>
        <p>
          These terms are governed by the laws of the State of California, USA. Any disputes will first be
          addressed through good-faith negotiation with me. If unresolved, the parties agree to pursue binding
          arbitration in California, unless a different venue is mutually agreed.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Updates</h2>
        <p>
          I may update these terms as new features launch. Material changes will be announced via the website or
          email prior to the effective date. Continued use after updates take effect signifies acceptance.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Contact</h2>
        <p>
          Questions regarding these terms can be directed to
          {" "}
          <a href="mailto:himanshu@aheadterra.com" style={{ color: "#0d47a1", fontWeight: 600 }}>
            himanshu@aheadterra.com
          </a>
          .
        </p>
      </section>
      </div>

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
