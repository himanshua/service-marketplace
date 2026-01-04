import Link from "next/link";

export default function Footer() {
  return (
    <footer
      style={{
        background: "#0b1a33",
        color: "#e0ecff",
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
          <Link href="/how-to-order" style={{ color: "#8fbfff", textDecoration: "underline" }}>
            How to Request a Jyotishavidya Reading
          </Link>
          {" "}
          <a href="mailto:himanshu@aheadterra.com" style={{ color: "#8fbfff" }}>[Contact]</a>
        </div>
        <nav
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            fontSize: "0.9rem",
          }}
        >
          <Link href="/standards" style={{ color: "#8fbfff" }}>
            Standards & Privacy
          </Link>
          <Link href="/terms" style={{ color: "#8fbfff" }}>
            Terms & Conditions
          </Link>
          <Link href="/privacy" style={{ color: "#8fbfff" }}>
            Privacy Policy
          </Link>
          <a href="mailto:himanshu@aheadterra.com" style={{ color: "#8fbfff" }}>
            Contact
          </a>
        </nav>
      </div>
    </footer>
  );
}
