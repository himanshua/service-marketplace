"use client";

function firstTwoStackLines(error) {
  try {
    const stack = String(error?.stack || "").split("\n").map((line) => line.trim()).filter(Boolean);
    return stack.slice(0, 2).join("\n");
  } catch (_error) {
    return "";
  }
}

export default function GlobalError({ error, reset }) {
  const errorName = String(error?.name || "ClientError");
  const errorMessage = String(error?.message || "A client-side exception occurred.");
  const stackPreview = firstTwoStackLines(error);

  return (
    <main style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: "24px 16px", background: "#fff" }}>
      <section
        role="alert"
        style={{
          width: "min(680px, 100%)",
          border: "1px solid #fecaca",
          borderRadius: 14,
          padding: "18px",
          background: "#fff7f7",
          color: "#7f1d1d",
          overflowWrap: "anywhere",
        }}
      >
        <h1 style={{ margin: "0 0 8px", fontSize: 22 }}>This page could not finish loading</h1>
        <div style={{ fontSize: 13, lineHeight: 1.55 }}>
          <div><strong>{errorName}</strong></div>
          <div>{errorMessage}</div>
          {stackPreview ? (
            <pre style={{ margin: "10px 0", whiteSpace: "pre-wrap", fontSize: 11, lineHeight: 1.45 }}>{stackPreview}</pre>
          ) : null}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
          <button
            type="button"
            onClick={() => {
              try {
                if (typeof reset === "function") reset();
              } catch (_resetError) {
                if (typeof window !== "undefined") window.location.reload();
              }
            }}
            style={{ minHeight: 44, padding: "10px 16px", borderRadius: 999, border: "1px solid #0d47a1", background: "#0d47a1", color: "#fff", fontWeight: 900, cursor: "pointer" }}
          >
            Retry
          </button>
          <a
            href="https://wa.me/919336254564"
            target="_blank"
            rel="noopener noreferrer"
            style={{ minHeight: 44, display: "inline-flex", alignItems: "center", padding: "10px 16px", borderRadius: 999, background: "#16a34a", color: "#fff", fontWeight: 900, textDecoration: "none" }}
          >
            Continue booking on WhatsApp
          </a>
        </div>
      </section>
    </main>
  );
}
