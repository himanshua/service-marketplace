import { HomeRow } from "../components/HomeRow";

export const metadata = {
  title: "AheadTerra User Data Deletion Instructions",
  description:
    "Instructions for requesting deletion of personal data and Facebook/Meta-connected data held by AheadTerra.",
  keywords: [
    "aheadterra data deletion",
    "facebook data deletion instructions",
    "meta user data deletion",
    "delete aheadterra account data",
    "privacy data removal request",
  ],
};

export const dynamic = "force-dynamic";

export default function DataDeletionPage() {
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
          id="data-deletion-main"
          imgSrc="/images/Himanshu-Tiwari.png"
          imgAlt="AheadTerra user data deletion instructions"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <div style={{ color: "#1f2a44", lineHeight: 1.65, maxWidth: 900 }}>
            <h1 data-cms-field="title" style={{ fontSize: "2rem", marginBottom: 16 }}>
              AheadTerra User Data Deletion Instructions
            </h1>
            <p data-cms-field="subtitle" style={{ marginBottom: 18 }}>
              This page explains how you can request deletion of personal information and any Facebook/Meta-connected
              data associated with AheadTerra. I, Himanshu Tiwari, operate AheadTerra solely, and I handle deletion
              requests directly in line with the AheadTerra Privacy Policy.
            </p>

            <div data-cms-section="content-cards" data-cms-repeatable="content-cards">
              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Remove AheadTerra Access from Facebook/Meta Directly</h2>
                <ol style={{ paddingLeft: 22 }}>
                  <li>Log in to your Facebook account and open <strong>Settings &amp; Privacy</strong>.</li>
                  <li>Go to <strong>Settings</strong> and select <strong>Apps and Websites</strong>.</li>
                  <li>Find <strong>AheadTerra</strong> in the list of connected apps.</li>
                  <li>Select <strong>Remove</strong> to revoke AheadTerra&apos;s access to your Facebook/Meta account.</li>
                </ol>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Request Data Deletion from AheadTerra</h2>
                <p style={{ marginBottom: 10 }}>
                  To request removal of data stored by AheadTerra, send an email to{" "}
                  <a href="mailto:himanshu@aheadterra.com" style={{ color: "#0d47a1", fontWeight: 600 }}>
                    himanshu@aheadterra.com
                  </a>{" "}
                  with the subject line <strong>&ldquo;Facebook/Meta Data Deletion Request&rdquo;</strong>.
                </p>
                <ul style={{ paddingLeft: 22 }}>
                  <li>Your full name</li>
                  <li>Your registered email address or account identifier</li>
                  <li>Confirmation of the Facebook/Meta-connected or AheadTerra data you want deleted</li>
                </ul>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>What Data Is Deleted</h2>
                <p>
                  Depending on your request and what you shared with AheadTerra, eligible data may include your
                  account profile details, connected OAuth tokens or permissions (such as Facebook/Meta tokens), and
                  associated stored records. Certain records may be retained where required for legal, tax, security,
                  or compliance obligations.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Response Process</h2>
                <p>
                  After receiving your request, we will review your request and confirm the applicable timeline. Where
                  necessary, we may ask you to verify your identity before deleting account data, and we will notify
                  you once processing is complete.
                </p>
              </section>

              <section style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>Contact</h2>
                <p>
                  Primary email for data deletion requests:{" "}
                  <a href="mailto:himanshu@aheadterra.com" style={{ color: "#0d47a1", fontWeight: 600 }}>
                    himanshu@aheadterra.com
                  </a>
                  .
                </p>
                <p style={{ marginTop: 8 }}>
                  Optional support channel (WhatsApp):{" "}
                  <a href="https://wa.me/919336254564" style={{ color: "#0d47a1", fontWeight: 600 }}>
                    +91 93362 54564
                  </a>
                  .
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
