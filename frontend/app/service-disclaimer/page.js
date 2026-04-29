import { HomeRow } from "../components/HomeRow";

export const metadata = {
  title: "AheadTerra Service Disclaimer",
  description:
    "Professional disclaimer for astrology, tarot, numerology, and consultation guidance services offered on AheadTerra.",
  keywords: [
    "astrology disclaimer",
    "tarot disclaimer",
    "numerology disclaimer",
    "consultation no guarantee",
    "AheadTerra liability disclaimer",
  ],
};

export const dynamic = "force-dynamic";

export default function ServiceDisclaimerPage() {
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
          id="service-disclaimer-main"
          imgSrc="/images/Himanshu-Tiwari.png"
          imgAlt="AheadTerra service disclaimer"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ color: "#1f2a44", lineHeight: 1.65, maxWidth: 900 }}>
            <h1 style={{ fontSize: "2rem", marginBottom: 16 }}>Astrology & Advisory Service Disclaimer</h1>
            <p style={{ marginBottom: 18 }}>
              AheadTerra provides astrology, tarot, numerology, and related guidance as advisory and reflective
              services. These services are intended to support personal insight and planning, not to provide
              guaranteed outcomes.
            </p>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>No Outcome Guarantee</h2>
              <ul style={{ paddingLeft: 22 }}>
                <li>No guarantee is made regarding marriage, career, finance, health, litigation, or timing outcomes</li>
                <li>Readings are interpretive opinions based on available inputs and traditional frameworks</li>
                <li>Final decisions, actions, and consequences remain solely with the customer</li>
              </ul>
            </section>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Not a Substitute for Licensed Advice</h2>
              <p>
                AheadTerra services are not medical, psychiatric, legal, financial, or investment advice.
                Customers should consult licensed professionals before making high-impact decisions.
              </p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Limitation of Responsibility</h2>
              <p>
                To the maximum extent allowed by law, AheadTerra is not responsible for direct, indirect,
                incidental, or consequential loss arising from interpretation or use of consultation content.
              </p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Customer Acknowledgement</h2>
              <p>
                By purchasing or using services, you acknowledge that guidance is discretionary in nature and that
                no promise or warranty of result is offered.
              </p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Contact</h2>
              <p>
                Questions regarding this disclaimer can be sent to
                {" "}
                <a href="mailto:himanshu@aheadterra.com" style={{ color: "#0d47a1", fontWeight: 600 }}>
                  himanshu@aheadterra.com
                </a>
                .
              </p>
            </section>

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
