import Link from "next/link";

const BHAVA_LINKS = [
  { href: "/10", label: "1st House" },
  { href: "/11", label: "2nd House" },
  { href: "/12", label: "3rd House" },
  { href: "/13", label: "4th House" },
  { href: "/14", label: "5th House" },
  { href: "/15-6th-house-ari-bhava-vedic-astrology", label: "6th House" },
  { href: "/16-7th-house-marriage-vedic-astrology", label: "7th House" },
  { href: "/18", label: "8th House" },
  { href: "/19", label: "9th House" },
  { href: "/20", label: "10th House" },
];

export default function BhavaQuickLinks({ currentPath }) {
  const links = BHAVA_LINKS.filter((item) => item.href !== currentPath);

  return (
    <nav aria-label="Related bhava pages" style={{ margin: "14px auto", maxWidth: 980, padding: "0 12px" }}>
      <div style={{ background: "#f7f9fc", border: "1px solid #dbe3ef", borderRadius: 10, padding: "10px 12px" }}>
        <p style={{ margin: "0 0 8px", fontWeight: 700, color: "#23344d", fontSize: 14 }}>
          Related Bhava Pages
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                color: "#0d47a1",
                textDecoration: "underline",
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
