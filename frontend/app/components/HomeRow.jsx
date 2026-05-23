export function HomeRow({ label, imgSrc, imgAlt, imgStyle = {}, leftContent, children, id, leftColWidth = 320, minHeight = 250 }) {
  const parsedWidth = Number(leftColWidth);
  const colWidth = Number.isFinite(parsedWidth) && parsedWidth > 0 ? parsedWidth : 320;
  const parsedMinHeight = Number(minHeight);
  const rowMinHeight = Number.isFinite(parsedMinHeight) && parsedMinHeight > 0 ? parsedMinHeight : 250;
  return (
    <div id={id} className="home-row at-home-row" style={{ display: "flex", borderBottom: "1px solid rgba(186, 230, 253, 0.7)", alignItems: "stretch", minHeight: rowMinHeight, width: "100%" }}>
      <div className="home-image-col at-home-image-col" style={{ minWidth: colWidth, maxWidth: colWidth, width: colWidth }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            justifyContent: "flex-start",
            width: "100%",
          }}
        >
          {label && <span className="at-home-row-label" style={{ marginBottom: 8, fontWeight: 700 }}>{label}</span>}
          {leftContent}
          {imgSrc && (
            <img
              src={imgSrc}
              alt={imgAlt}
              className="home-hero-image"
              loading="lazy"
              decoding="async"
              width={420}
              height={320}
              onError={(event) => {
                const fallbackSrc = "/images/Terra2.png";
                if (event.currentTarget.src.includes(fallbackSrc)) return;
                event.currentTarget.src = fallbackSrc;
              }}
              style={{
                borderRadius: "12px",
                width: "100%",
                maxWidth: 420,
                height: 320,
                maxHeight: 320,
                objectFit: "contain",
                background: "#fff",
                display: "block",
                margin: "0 auto",
                ...imgStyle,
              }}
            />
          )}
        </div>
      </div>
      <div
        className="home-content-col at-home-content-col"
        style={{
          flex: 1,
          padding: "18px 24px",
          boxSizing: "border-box",
          background: "#fff",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div className="at-home-content-inner">{children}</div>
      </div>
    </div>
  );
}
