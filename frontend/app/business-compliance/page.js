import { HomeRow } from "../components/HomeRow";

export const metadata = {
  title: "AheadTerra Business Compliance",
  description:
    "Business identity, proprietorship declaration, GST information, and billing compliance for AheadTerra services.",
  keywords: [
    "AheadTerra proprietorship",
    "AheadTerra GST",
    "astrology service billing",
    "consultation business compliance",
  ],
};

export const dynamic = "force-dynamic";

export default function BusinessCompliancePage() {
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
          id="business-compliance-main"
          imgSrc="/images/Himanshu-Tiwari.png"
          imgAlt="AheadTerra business compliance"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ color: "#1f2a44", lineHeight: 1.65, maxWidth: 900 }}>
            <h1 style={{ fontSize: "2rem", marginBottom: 16 }}>AheadTerra Business & GST Compliance</h1>
            <p style={{ marginBottom: 18 }}>
              AheadTerra is operated as a sole proprietorship by Himanshu Tiwari. This page summarizes business
              identity, invoicing, and tax-related disclosures used for customer transparency and payment-network
              compliance.
            </p>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Business Structure</h2>
              <ul style={{ paddingLeft: 22 }}>
                <li>Legal form: Sole Proprietorship</li>
                <li>Business owner/operator: Himanshu Tiwari</li>
                <li>Primary nature of service: Digital consultation and advisory services</li>
                <li>Service channels: AheadTerra websites, email, and approved partner platforms</li>
              </ul>
            </section>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>GST & Billing</h2>
              <ul style={{ paddingLeft: 22 }}>
                <li>GSTIN: 09AIIPT4568L2ZC</li>
                <li>Invoices are issued for paid services where applicable</li>
                <li>Tax treatment may vary by service type, customer location, and payment method</li>
                <li>For GST invoice requests, customers should email with order reference and billing details</li>
              </ul>
            </section>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Cross-Border Payments</h2>
              <p>
                International payments may be processed in USD or other supported currencies through approved
                gateways. Final settlement, exchange conversion, and card network handling are governed by the
                payment processor and issuing bank.
              </p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Regulatory Note</h2>
              <p>
                This page is a business transparency notice and does not replace formal legal, tax, or accounting
                advice. For statutory interpretation or compliance opinions, users should consult a qualified CA,
                tax practitioner, or legal professional in their jurisdiction.
              </p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Compliance Contact</h2>
              <p>
                For invoice or compliance queries, contact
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
