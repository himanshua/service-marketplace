export function HomeRow({ label, imgSrc, imgAlt, imgStyle = {}, leftContent, children, id, leftColWidth = 320 }) {
  const parsedWidth = Number(leftColWidth);
  const colWidth = Number.isFinite(parsedWidth) && parsedWidth > 0 ? parsedWidth : 320;
  const fallbackImg = "/images/Himanshu-Tiwari.png";
  return (
    <div id={id} style={{ display: "flex", borderBottom: "2px solid #bdbdbd", alignItems: "stretch", minHeight: 250 }}>
      <div className="home-image-col" style={{ minWidth: colWidth, maxWidth: colWidth, width: colWidth }}>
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
          {label && <span style={{ marginBottom: 8, fontWeight: 600 }}>{label}</span>}
          {leftContent}
          {imgSrc && (
            <img
              src={imgSrc}
              alt={imgAlt}
              className="home-hero-image"
              onError={(event) => {
                const img = event.currentTarget;
                if (img.dataset.fallbackApplied === "1") return;
                img.dataset.fallbackApplied = "1";
                img.src = fallbackImg;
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
        className="home-content-col"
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
        {children}
      </div>
    </div>
  );
}
