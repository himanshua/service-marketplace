import Link from "next/link";

export default function Footer() {
  const companyBoard = String(process.env.NEXT_PUBLIC_COMPANY_BOARD || "").trim();
  const gstin = String(process.env.NEXT_PUBLIC_GSTIN || "").trim();
  const showBusinessLine = Boolean(companyBoard || gstin);

  // Optional board images (e.g. GST certificate / company board photos)
  // Defaults match files currently in `public/images/`.
  const boardImage1 = String(process.env.NEXT_PUBLIC_COMPANY_BOARD_IMAGE_1 || "/images/Terra.jfif").trim();
  const boardImage2 = String(process.env.NEXT_PUBLIC_COMPANY_BOARD_IMAGE_2 || "/images/Terra2.png").trim();
  const boardImage3 = String(process.env.NEXT_PUBLIC_COMPANY_BOARD_IMAGE_3 || "").trim();
  const boardImages = [boardImage1, boardImage2, boardImage3].filter(Boolean);
  const showBoardImages = boardImages.length > 0;

  return (
    <footer
      style={{
        background: "linear-gradient(140deg, #0f2237 0%, #123a59 58%, #0f766e 100%)",
        color: "#e2e8f0",
        padding: "22px 20px",
        marginTop: "auto",
        borderTop: "1px solid rgba(186, 230, 253, 0.45)",
        boxShadow: "0 -8px 22px rgba(15, 23, 42, 0.2)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          maxWidth: 960,
          margin: "0 auto",
          background: "linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.03) 100%)",
          border: "1px solid rgba(186, 230, 253, 0.34)",
          borderRadius: 14,
          padding: "14px 16px",
        }}
      >
        <div style={{ fontSize: "0.9rem", lineHeight: 1.6 }}>
          <span data-cms-realty-home-key="footer-copy">© 2007-2026 AheadTerra. Operated solely by Himanshu Tiwari —</span>
          {" "}
          <a
            href="https://astro.aheadterra.com/how-to-order"
            style={{ color: "#fde68a", textDecoration: "underline" }}
          >
            How to Request a Jyotishavidya Reading
          </a>
          {" "}
          <a data-cms-realty-home-key="footer-contact-label" href="mailto:himanshu@aheadterra.com" style={{ color: "#fde68a" }}>[Contact]</a>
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

        {showBoardImages ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            {boardImages.map((src) => (
              <a
                key={src}
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#fde68a", textDecoration: "underline" }}
              >
                <img
                  src={src}
                  alt="Company board"
                  loading="lazy"
                  style={{ height: 56, width: "auto", maxWidth: 260, objectFit: "contain", borderRadius: 8, border: "1px solid rgba(186, 230, 253, 0.45)", background: "#0d1b2f" }}
                />
                <span style={{ fontWeight: 800, fontSize: 13 }}>Open board</span>
              </a>
            ))}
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
          <a href="https://security.aheadterra.com/standards" style={{ color: "#fde68a" }}>
            Standards & Privacy
          </a>
          <a href="https://security.aheadterra.com/terms" style={{ color: "#fde68a" }}>
            Terms & Conditions
          </a>
          <a href="https://security.aheadterra.com/privacy" style={{ color: "#fde68a" }}>
            Privacy Policy
          </a>
          <a href="https://security.aheadterra.com/data-deletion" style={{ color: "#fde68a" }}>
            Data Deletion
          </a>
        </nav>
      </div>
    </footer>
  );
}
