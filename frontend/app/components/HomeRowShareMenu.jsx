"use client";

import { useMemo, useState } from "react";
import { compressToEncodedURIComponent } from "lz-string";

const SHARE_ORIGIN = "https://aheadterra.com";
const PLATFORM_ICONS = {
  WhatsApp: "🟢",
  Telegram: "✈️",
  X: "✖️",
  Facebook: "📘",
  LinkedIn: "💼",
  Email: "✉️",
};

function toAbsoluteImage(imagePath) {
  if (!imagePath || typeof imagePath !== "string") return "";
  const trimmed = imagePath.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${SHARE_ORIGIN}${trimmed}`;
  return `${SHARE_ORIGIN}/${trimmed}`;
}

function buildPreviewUrl({ title, description, image, key, slug, targetUrl }) {
  if (typeof slug === "string" && slug.trim()) {
    return `${SHARE_ORIGIN}/share/${slug.trim()}`;
  }

  const payload = {
    t: title || "AheadTerra Share",
    d: description || "Shared from AheadTerra.",
    i: toAbsoluteImage(image),
    c: key || "home-row",
    m: "aheadterra",
    u: targetUrl || `${SHARE_ORIGIN}/`,
  };

  const token = compressToEncodedURIComponent(JSON.stringify(payload));
  if (!token) return `${SHARE_ORIGIN}/`;
  return `${SHARE_ORIGIN}/share/preview/${token}`;
}

export default function HomeRowShareMenu({ rowId, title, targets = [], shareLabel = "Share", cmsInventory = false }) {
  const [copyStatus, setCopyStatus] = useState("idle");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const normalizedTargets = useMemo(() => {
    const currentPath = typeof window !== "undefined" ? window.location.pathname : "/";
    const rowAnchor = rowId ? `${SHARE_ORIGIN}${currentPath}#${rowId}` : `${SHARE_ORIGIN}${currentPath}`;

    return (targets || []).map((target, index) => {
      const targetTitle = target?.title || title || "AheadTerra";
      const targetDescription = target?.description || `${targetTitle} - shared from AheadTerra.`;
      const targetSlug = target?.slug || "";
      return {
        key: target?.key || `${rowId || "row"}-${index + 1}`,
        label: target?.label || `Image ${index + 1}`,
        shareUrl: buildPreviewUrl({
          title: targetTitle,
          description: targetDescription,
          image: target?.image,
          key: target?.key || `${rowId || "row"}-${index + 1}`,
          slug: targetSlug,
          targetUrl: target?.rowUrl || rowAnchor,
        }),
        image: target?.image || "",
        rowUrl: target?.rowUrl || rowAnchor,
      };
    });
  }, [targets, rowId, title]);

  const selectedTarget = normalizedTargets[selectedIndex] || normalizedTargets[0] || null;
  if (!selectedTarget) return null;

  const encodedUrl = encodeURIComponent(selectedTarget.shareUrl);
  const encodedTitle = encodeURIComponent(title || selectedTarget.label || "AheadTerra");
  const encodedText = encodeURIComponent(`${title || selectedTarget.label} ${selectedTarget.shareUrl}`);

  const shareLinks = [
    { label: "WhatsApp", href: `https://api.whatsapp.com/send?text=${encodedText}` },
    { label: "Telegram", href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}` },
    { label: "X", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
    { label: "Email", href: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(selectedTarget.shareUrl)}` },
  ];

  async function handleCopyLink() {
    if (!navigator?.clipboard) {
      setCopyStatus("error");
      window.setTimeout(() => setCopyStatus("idle"), 1500);
      return;
    }

    try {
      await navigator.clipboard.writeText(selectedTarget.shareUrl);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }

    window.setTimeout(() => setCopyStatus("idle"), 1500);
  }

  return (
    <details
      data-cms-inventory-control={cmsInventory ? "row-share" : undefined}
      style={{
        alignSelf: "flex-end",
        marginBottom: 6,
        background: "rgba(255,255,255,0.96)",
        border: "1px solid #93c5fd",
        borderRadius: 10,
        padding: "4px 8px",
        minWidth: 150,
      }}
    >
      <summary style={{ cursor: "pointer", color: "#1d4ed8", fontWeight: 700, fontSize: 12 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span>{shareLabel}</span>
          <span aria-hidden="true" style={{ color: "#0f766e", fontSize: 11, letterSpacing: 1 }}>
            🟢✈️✖️
          </span>
          {shareLabel !== "Share" ? (
            <span style={{ color: "#0f766e", fontSize: 11, fontWeight: 800 }}>video</span>
          ) : null}
        </span>
      </summary>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
        {normalizedTargets.length > 1 ? (
          <select
            value={String(selectedIndex)}
            onChange={(event) => setSelectedIndex(Number(event.target.value))}
            style={{
              fontSize: 11,
              fontWeight: 700,
              borderRadius: 8,
              border: "1px solid #bfdbfe",
              padding: "5px 8px",
              background: "#ffffff",
              color: "#1e3a8a",
            }}
          >
            {normalizedTargets.map((target, index) => (
              <option key={target.key} value={String(index)}>
                {target.label}
              </option>
            ))}
          </select>
        ) : null}

        <button
          type="button"
          onClick={handleCopyLink}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 11,
            fontWeight: 700,
            padding: "5px 8px",
            borderRadius: 999,
            border: "1px solid #bfdbfe",
            background: "#eff6ff",
            color: "#1e3a8a",
            cursor: "pointer",
          }}
        >
          {copyStatus === "copied" ? "Copied" : copyStatus === "error" ? "Copy failed" : "Copy Link"}
        </button>

        {shareLinks.map((item) => (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              textDecoration: "none",
              fontSize: 11,
              fontWeight: 700,
              padding: "5px 8px",
              borderRadius: 999,
              border: "1px solid #bfdbfe",
              background: "#eff6ff",
              color: "#1e3a8a",
              textAlign: "left",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span aria-hidden="true">{PLATFORM_ICONS[item.label] || "🔗"}</span>
              <span>{item.label}</span>
            </span>
          </a>
        ))}
      </div>
    </details>
  );
}
