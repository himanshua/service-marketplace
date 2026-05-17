"use client";

import { useEffect, useMemo, useRef } from "react";

function parseBeehiivCode(embedCode = "") {
  const srcMatch = embedCode.match(/src=["']([^"']+)["']/i);
  const formIdMatch = embedCode.match(/data-beehiiv-form=["']([^"']+)["']/i);
  return {
    src: srcMatch?.[1] || "",
    formId: formIdMatch?.[1] || "",
  };
}

export default function BeehiivNewsletterEmbed({ embedCode = "", embedUrl = "" }) {
  const containerRef = useRef(null);

  const parsed = useMemo(() => parseBeehiivCode(String(embedCode || "").trim()), [embedCode]);
  const safeEmbedUrl = String(embedUrl || "").trim();

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    host.innerHTML = "";

    const hasScriptEmbed = /^https?:\/\//i.test(parsed.src) && parsed.formId.length > 0;
    if (!hasScriptEmbed) return;

    const script = document.createElement("script");
    script.async = true;
    script.src = parsed.src;
    script.setAttribute("data-beehiiv-form", parsed.formId);
    host.appendChild(script);

    return () => {
      host.innerHTML = "";
    };
  }, [parsed.formId, parsed.src]);

  if (/^https?:\/\//i.test(parsed.src) && parsed.formId.length > 0) {
    return <div ref={containerRef} />;
  }

  if (/^https?:\/\//i.test(safeEmbedUrl)) {
    return (
      <iframe
        src={safeEmbedUrl}
        title="Beehiiv Weekly Newsletter Signup"
        style={{
          width: "100%",
          minHeight: 176,
          border: "1px solid rgba(186, 230, 253, 0.35)",
          borderRadius: 12,
          background: "#ffffff",
        }}
      />
    );
  }

  return (
    <div
      style={{
        display: "grid",
        gap: 8,
        padding: "12px 14px",
        borderRadius: 12,
        background: "rgba(255,255,255,0.96)",
        color: "#0f172a",
        border: "1px solid rgba(186, 230, 253, 0.35)",
      }}
    >
      <strong style={{ fontSize: 14 }}>Beehiiv embed code needed</strong>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
        Set NEXT_PUBLIC_BEEHIIV_EMBED_CODE with your full Beehiiv script tag.
      </p>
    </div>
  );
}
