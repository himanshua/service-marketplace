"use client";

import { useMemo, useState } from "react";
import { compressToEncodedURIComponent } from "lz-string";

const SHARE_ORIGIN = "https://aheadterra.com";

function toAbsoluteImage(imagePath) {
  if (!imagePath || typeof imagePath !== "string") return "";
  const trimmed = imagePath.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${SHARE_ORIGIN}${trimmed}`;
  return `${SHARE_ORIGIN}/${trimmed}`;
}

function buildPreviewUrl({ title, description, image, key }) {
  const payload = {
    t: title || "AheadTerra Share",
    d: description || "Shared from AheadTerra.",
    i: toAbsoluteImage(image),
    c: key || "home-row",
    m: "aheadterra",
  };

  const token = compressToEncodedURIComponent(JSON.stringify(payload));
  if (!token) return `${SHARE_ORIGIN}/`;
  return `${SHARE_ORIGIN}/share/preview/${token}`;
}

export default function HomeRowShareMenu({ rowId, title, targets = [] }) {
  const [copyStatus, setCopyStatus] = useState("idle");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const normalizedTargets = useMemo(() => {
    const currentPath = typeof window !== "undefined" ? window.location.pathname : "/";
    const rowAnchor = rowId ? `${SHARE_ORIGIN}${currentPath}#${rowId}` : `${SHARE_ORIGIN}${currentPath}`;

    return (targets || []).map((target, index) => {
      const targetTitle = target?.title || title || "AheadTerra";
      const targetDescription = target?.description || `${targetTitle} - shared from AheadTerra.`;
      return {
        key: target?.key || `${rowId || "row"}-${index + 1}`,
        label: target?.label || `Image ${index + 1}`,
        shareUrl: buildPreviewUrl({
          title: targetTitle,
          description: targetDescription,
          image: target?.image,
          key: target?.key || `${rowId || "row"}-${index + 1}`,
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
    <div
      style={{
        alignSelf: "stretch",
        marginBottom: 8,
        border: "1px solid #93c5fd",
        borderRadius: 10,
        padding: "6px 8px",
        background: "linear-gradient(180deg, #ffffff 0%, #eff6ff 100%)",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      <p style={{ margin: "0 0 6px", fontSize: 11, fontWeight: 800, color: "#1e3a8a", letterSpacing: 0.2 }}>Share This Row</p>

      {normalizedTargets.length > 1 ? (
        <select
          value={String(selectedIndex)}
          onChange={(event) => setSelectedIndex(Number(event.target.value))}
          style={{
            width: "100%",
            fontSize: 11,
            fontWeight: 700,
            borderRadius: 8,
            border: "1px solid #bfdbfe",
            padding: "5px 8px",
            background: "#ffffff",
            color: "#1e3a8a",
            marginBottom: 6,
          }}
        >
          {normalizedTargets.map((target, index) => (
            <option key={target.key} value={String(index)}>
              {target.label}
            </option>
          ))}
        </select>
      ) : null}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        <button
          type="button"
          onClick={handleCopyLink}
          style={{
            fontSize: 11,
            fontWeight: 800,
            padding: "5px 8px",
            borderRadius: 999,
            border: "1px solid #bfdbfe",
            background: "#1d4ed8",
            color: "#ffffff",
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
            }}
          >
            {item.label}
          </a>
        ))}
      </div>
    </div>
  );
}
