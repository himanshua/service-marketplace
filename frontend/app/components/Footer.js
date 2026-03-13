import Link from "next/link";

export default function Footer() {
  const companyBoard = String(process.env.NEXT_PUBLIC_COMPANY_BOARD || "").trim();
  const gstin = String(process.env.NEXT_PUBLIC_GSTIN || "").trim();
  const showBusinessLine = Boolean(companyBoard || gstin);

  return (
    <footer
      style={{
        background: "#121212",
        color: "#f2f2f2",
        padding: "24px 20px",
        marginTop: "auto",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          maxWidth: 960,
          margin: "0 auto",
        }}
      >
        <div style={{ fontSize: "0.9rem", lineHeight: 1.6 }}>
          © 2007-2026 AheadTerra. Operated solely by Himanshu Tiwari —
          {" "}
          <Link href="/how-to-order" style={{ color: "#f5b342", textDecoration: "underline" }}>
            How to Request a Jyotishavidya Reading
          </Link>
          {" "}
          <a href="mailto:himanshu@aheadterra.com" style={{ color: "#f5b342" }}>[Contact]</a>
        </div>

        {showBusinessLine ? (
          <div style={{ fontSize: "0.9rem", lineHeight: 1.6, color: "#f2f2f2" }}>
            {companyBoard ? (
              <>
                <span style={{ fontWeight: 800 }}>Business:</span> {companyBoard}
              </>
            ) : null}
            {companyBoard && gstin ? " • " : null}
            {gstin ? (
              <>
                <span style={{ fontWeight: 800 }}>GSTIN:</span> {gstin}
              </>
            ) : null}
          </div>
        ) : null}

        <nav
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            fontSize: "0.9rem",
          }}
        >
          <Link href="/standards" style={{ color: "#f5b342" }}>
            Standards & Privacy
          </Link>
          <Link href="/terms" style={{ color: "#f5b342" }}>
            Terms & Conditions
          </Link>
          <Link href="/privacy" style={{ color: "#f5b342" }}>
            Privacy Policy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
