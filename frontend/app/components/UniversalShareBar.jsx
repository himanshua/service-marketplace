"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { compressToEncodedURIComponent } from "lz-string";
import { shareItems } from "../share/data";

const SHARE_SLUG_ORIGIN = "https://aheadterra.com";

const sharePlatforms = [
  {
    key: "facebook",
    label: "Facebook",
    color: "#1877f2",
    icon: "facebook",
    buildUrl: ({ url, title }) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(title)}`,
  },
  {
    key: "instagram",
    label: "Instagram",
    color: "#e1306c",
    icon: "instagram",
    buildUrl: ({ url }) => `https://www.instagram.com/?url=${encodeURIComponent(url)}`,
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    color: "#0a66c2",
    icon: "linkedin",
    buildUrl: ({ url, title }) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    color: "#25d366",
    icon: "whatsapp",
    buildUrl: ({ url, title }) =>
      `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} ${url}`)}`,
  },
  {
    key: "telegram",
    label: "Telegram",
    color: "#24a1de",
    icon: "telegram",
    buildUrl: ({ url, title }) =>
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  },
  {
    key: "x",
    label: "X",
    color: "#000",
    icon: "x",
    buildUrl: ({ url, title }) =>
      `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  },
  {
    key: "reddit",
    label: "Reddit",
    color: "#FF4500",
    icon: "reddit",
    buildUrl: ({ url, title }) =>
      `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
  },
  {
    key: "pinterest",
    label: "Pinterest",
    color: "#E60023",
    icon: "pinterest",
    buildUrl: ({ url, title }) =>
      `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&description=${encodeURIComponent(title)}`,
  },
  {
    key: "email",
    label: "Email",
    color: "#7a8797",
    icon: "email",
    buildUrl: ({ url, title }) =>
      `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`,
  },
];

// SVG icons for each platform
const platformIcons = {
  facebook: (
    // Official Facebook SVG
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="16" fill="#1877F2"/>
      <path d="M21.5 16.1c0-3.4-2.7-6.1-6.1-6.1s-6.1 2.7-6.1 6.1c0 3.1 2.3 5.7 5.3 6v-4.2h-1.6v-1.8h1.6v-1.4c0-1.6 1-2.5 2.5-2.5.7 0 1.4.1 1.4.1v1.6h-.8c-.8 0-1 .4-1 .9v1.2h1.7l-.3 1.8h-1.4V22c3-.3 5.3-2.9 5.3-6z" fill="#fff"/>
    </svg>
  ),
  linkedin: (
    // Official LinkedIn SVG
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="16" fill="#0A66C2"/>
      <rect x="10" y="13" width="2" height="7" fill="#fff"/>
      <rect x="10" y="10" width="2" height="2" fill="#fff"/>
      <rect x="14" y="13" width="2" height="7" fill="#fff"/>
      <rect x="18" y="16" width="2" height="4" fill="#fff"/>
      <rect x="14" y="10" width="6" height="2" fill="#fff"/>
    </svg>
  ),
  instagram: (
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <defs>
        <radialGradient id="ig-grad" cx="0.2" cy="0.2" r="1">
          <stop offset="0%" stopColor="#feda75" />
          <stop offset="35%" stopColor="#fa7e1e" />
          <stop offset="65%" stopColor="#d62976" />
          <stop offset="100%" stopColor="#962fbf" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="16" fill="url(#ig-grad)" />
      <rect x="9" y="9" width="14" height="14" rx="4" fill="none" stroke="#fff" strokeWidth="2" />
      <circle cx="16" cy="16" r="4" fill="none" stroke="#fff" strokeWidth="2" />
      <circle cx="21" cy="11" r="1.3" fill="#fff" />
    </svg>
  ),
  whatsapp: (
    // Official WhatsApp SVG
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="16" fill="#25D366"/>
      <path d="M22.1 10.1A8.1 8.1 0 0 0 8.1 22.1l-1.1 3.8 3.8-1.1A8.1 8.1 0 1 0 22.1 10.1zm-6.1 13.1a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm3.1-5.1c-.2-.1-.5-.2-.7-.1-.2.1-.4.4-.5.6-.1.2-.3.2-.5.1-1-.4-1.7-1.3-1.8-2.3 0-.2.1-.4.2-.5.1-.2.3-.4.4-.5.1-.2.1-.4 0-.6-.1-.2-.2-.3-.4-.4-.2-.1-.4-.1-.6 0-.5.2-.9.7-1 1.2-.2 1 .2 2 1 2.7.8.7 1.8 1.1 2.7 1 .6-.1 1-.5 1.2-1 .1-.2.1-.4 0-.6-.1-.2-.2-.3-.4-.4z" fill="#fff"/>
    </svg>
  ),
  telegram: (
    // Official Telegram SVG
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="16" fill="#0088CC"/>
      <path d="M23.1 10.3l-2.8 12.3c-.2.8-.7 1-1.4.6l-3.9-2.9-1.9-.9c-.4-.2-.4-.6 0-.8l7.2-6.4c.3-.3.7 0 .6.4l-1.1 4.7c-.1.4-.5.6-.9.5l-2.2-.7c-.4-.1-.5-.5-.2-.8l4.8-4.3c.3-.3.7 0 .6.4z" fill="#fff"/>
    </svg>
  ),
  x: (
    // Official X (Twitter) SVG
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="16" fill="#000"/>
      <path d="M20.7 10h-2l-2.7 3.9L13.3 10h-2l3.5 5-3.5 5h2l2.7-3.9 2.7 3.9h2l-3.5-5z" fill="#fff"/>
    </svg>
  ),
  reddit: (
    // Official Reddit SVG
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="16" fill="#FF4500"/>
      <ellipse cx="16" cy="20" rx="7" ry="4" fill="#fff"/>
      <circle cx="13" cy="18" r="1.5" fill="#FF4500"/>
      <circle cx="19" cy="18" r="1.5" fill="#FF4500"/>
      <ellipse cx="16" cy="21" rx="2" ry="1" fill="#FF4500"/>
      <circle cx="10" cy="12" r="2" fill="#fff"/>
      <circle cx="22" cy="12" r="2" fill="#fff"/>
      <circle cx="10" cy="12" r="1" fill="#FF4500"/>
      <circle cx="22" cy="12" r="1" fill="#FF4500"/>
    </svg>
  ),
  pinterest: (
    // Official Pinterest SVG
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="16" fill="#E60023"/>
      <path d="M16 10c-3.3 0-6 2.5-6 5.7 0 2.1 1.3 3.3 2.1 3.3.3 0 .5-.2.5-.5 0-.2-.1-.8-.1-1.1 0-.4-.2-.5-.4-.8-.3-.4-.1-1 .2-1.2.3-.2.7-.1 1 .2.3.4.5 1 .5 1.4 0 .5-.2 1.1-.2 1.4 0 .3.2.5.5.5 1.2 0 2.1-1.2 2.1-2.7 0-2.2-1.8-4-4-4z" fill="#fff"/>
    </svg>
  ),
  email: (
    // Official Email SVG
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="16" fill="#7a8797"/>
      <rect x="8" y="12" width="16" height="8" rx="2" fill="#fff"/>
      <path d="M8 12l8 6 8-6" stroke="#7a8797" strokeWidth="1.5"/>
    </svg>
  ),
};

export default function UniversalShareBar({
  shareChoices = [],
  shareImages = {},
  shareBaseUrl = "https://aheadterra.com/share",
  mode = "floating",
}) {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [pendingPlatform, setPendingPlatform] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState("");
  const [desktopWhatsappFallback, setDesktopWhatsappFallback] = useState(null);
  const [detectedImages, setDetectedImages] = useState({});
  const desktopWhatsappRef = useRef({
    timer: null,
    finalizer: null,
    handleVisibilityChange: null,
    handleBlur: null,
    handleFocus: null,
  });

  const absolutizeUrl = (value) => {
    if (!value || typeof value !== "string") return "";
    try {
      return new URL(value, window.location.origin).href;
    } catch (_error) {
      return value;
    }
  };

  const hashText = (value) => {
    const source = String(value || "");
    let hash = 0;
    for (let i = 0; i < source.length; i += 1) {
      hash = ((hash << 5) - hash + source.charCodeAt(i)) | 0;
    }
    return Math.abs(hash).toString(36);
  };

  const appendQueryParam = (rawUrl, key, val) => {
    try {
      const parsed = new URL(rawUrl, window.location.origin);
      parsed.searchParams.set(key, val);
      return parsed.toString();
    } catch (_error) {
      const glue = rawUrl.includes("?") ? "&" : "?";
      return `${rawUrl}${glue}${encodeURIComponent(key)}=${encodeURIComponent(val)}`;
    }
  };

  const buildDynamicSharePreviewUrl = (payload, choiceKey) => {
    const title = payload?.title || payload?.label || document.title || "AheadTerra";
    const description = payload?.description || "Shared from AheadTerra";
    const image = absolutizeUrl(payload?.image || "");
    const imageForToken = (() => {
      try {
        const parsed = new URL(image);
        if (parsed.origin === window.location.origin) {
          return `${parsed.pathname}${parsed.search}`;
        }
      } catch (_error) {
        // keep original value when URL parsing fails
      }
      return image;
    })();

    const compactPayload = {
      t: title,
      d: description,
      i: imageForToken,
      m: "aheadterra",
      c: String(choiceKey || "share"),
      u: payload?.url || `${window.location.origin}${window.location.pathname}${window.location.search}${window.location.hash}`,
    };

    const token = compressToEncodedURIComponent(JSON.stringify(compactPayload));
    if (token) {
      return `${SHARE_SLUG_ORIGIN}/share/preview/${token}`;
    }

    const fallback = new URL(`${SHARE_SLUG_ORIGIN}/share`);
    fallback.searchParams.set("title", title);
    fallback.searchParams.set("description", description);
    if (image) fallback.searchParams.set("image", image);
    return fallback.toString();
  };

  const resolveShareTargetUrl = (payload, choiceKey) => {
    if (payload?.url) {
      return payload.url;
    }
    if (payload?.slug) {
      return `${SHARE_SLUG_ORIGIN}/share/${payload.slug}`;
    }
    return buildDynamicSharePreviewUrl(payload, choiceKey);
  };

  const allShareImages = useMemo(
    () => ({
      ...shareImages,
      ...detectedImages,
    }),
    [shareImages, detectedImages]
  );

  const shareItemImageIndex = useMemo(() => {
    const index = new Map();
    Object.values(shareItems).forEach((item) => {
      if (!item || typeof item !== "object") return;
      const src = item.image || item.ogImage;
      if (!src || !item.slug) return;
      const abs = absolutizeUrl(src);
      if (!abs) return;
      index.set(abs, {
        slug: item.slug,
        title: item.title || item.label,
        description: item.description,
        label: item.label,
      });
    });
    return index;
  }, []);

  const normalizedChoices = useMemo(() => {
    const explicit = shareChoices
      .map((choice) => (typeof choice === "string" ? choice : choice?.key))
      .filter((key) => key && allShareImages[key]);

    const extra = Object.keys(allShareImages).filter((key) => !explicit.includes(key));
    return [...explicit, ...extra];
  }, [shareChoices, allShareImages]);

  const hasChoices = normalizedChoices.length > 0;

  const platformMeta = useMemo(
    () => sharePlatforms.reduce((acc, platform) => ({ ...acc, [platform.key]: platform }), {}),
    []
  );

  const attemptCopy = (text, successMessage = "Caption copied to clipboard.") => {
    if (!text) return;
    const fallbackCopy = () => {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "absolute";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        const selection = document.getSelection();
        const selected = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
        textarea.select();
        const successful = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (selected) {
          selection.removeAllRanges();
          selection.addRange(selected);
        }
        if (successful) {
          setCopyFeedback(successMessage);
        }
        return successful;
      } catch (_error) {
        return false;
      }
    };

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopyFeedback(successMessage);
        })
        .catch(() => {
          const ok = fallbackCopy();
          if (!ok) {
            setCopyFeedback("Copy failed. Use Ctrl+C to paste manually.");
          }
        });
      return;
    }

    const ok = fallbackCopy();
    if (!ok) {
      setCopyFeedback("Copy failed. Use Ctrl+C to paste manually.");
    }
  };
  const clearDesktopWhatsappAttempt = (shouldClearMessage = true) => {
    const current = desktopWhatsappRef.current;
    if (current.timer) {
      window.clearTimeout(current.timer);
    }
    if (current.finalizer) {
      window.clearTimeout(current.finalizer);
    }
    if (current.handleVisibilityChange) {
      document.removeEventListener("visibilitychange", current.handleVisibilityChange);
    }
    if (current.handleBlur) {
      window.removeEventListener("blur", current.handleBlur);
    }
    if (current.handleFocus) {
      window.removeEventListener("focus", current.handleFocus);
    }
    desktopWhatsappRef.current = {
      timer: null,
      finalizer: null,
      handleVisibilityChange: null,
      handleBlur: null,
      handleFocus: null,
    };
    if (shouldClearMessage) {
      setDesktopWhatsappFallback(null);
    }
  };

  useEffect(() => () => {
    clearDesktopWhatsappAttempt();
  }, []);

  const handleOpenWebWhatsapp = () => {
    if (!desktopWhatsappFallback) return;
    window.open(`https://web.whatsapp.com/send?text=${desktopWhatsappFallback.encodedText}`, "_blank", "noopener,noreferrer");
    setDesktopWhatsappFallback(null);
  };

  const handleRetryDesktopWhatsapp = () => {
    if (!desktopWhatsappFallback) return;
    setDesktopWhatsappFallback(null);
    clearDesktopWhatsappAttempt();
    openShare("whatsapp", desktopWhatsappFallback.choiceKey, desktopWhatsappFallback.payloadSnapshot);
  };

  const openShare = (platformKey, shareKey, payloadSnapshot) => {
    const platform = platformMeta[platformKey];
    const payload = payloadSnapshot || allShareImages[shareKey];
    if (!platform || !payload) return;
    const targetUrl = resolveShareTargetUrl(payload, shareKey);
    const imageSignature = hashText(payload?.image || shareKey);
    const targetForPlatform = platformKey === "facebook"
      ? appendQueryParam(targetUrl, "v", imageSignature)
      : targetUrl;
    const shareTitle = payload.title || payload.label || "AheadTerra";
    const shareHref = platform.buildUrl({
      url: targetForPlatform,
      title: shareTitle,
    });

    if (platformKey === "whatsapp") {
      const shareText = `${shareTitle} ${targetForPlatform}`.trim();
      const encodedShareText = encodeURIComponent(shareText);
      const whatsappPrimaryLink = `whatsapp://send/?text=${encodedShareText}`;
      const whatsappSecondaryLink = `whatsapp://send?text=${encodedShareText}`;
      const whatsappWebUrl = `https://api.whatsapp.com/send?text=${encodedShareText}`;
      const isMobileDevice = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);

      if (isMobileDevice) {
        const fallbackTimer = window.setTimeout(() => {
          window.location.href = whatsappWebUrl;
        }, 900);

        window.location.href = whatsappPrimaryLink;

        window.setTimeout(() => {
          window.clearTimeout(fallbackTimer);
        }, 2000);
        return;
      }

      clearDesktopWhatsappAttempt();

      const handleVisibilityChange = () => {
        if (document.visibilityState === "hidden") {
          clearDesktopWhatsappAttempt();
        }
      };

      const handleBlur = () => {
        clearDesktopWhatsappAttempt();
      };

      const handleFocus = () => {
        if (!document.hidden) {
          clearDesktopWhatsappAttempt();
        }
      };

      document.addEventListener("visibilitychange", handleVisibilityChange);
      window.addEventListener("blur", handleBlur);
      window.addEventListener("focus", handleFocus);

      const fallbackTimer = window.setTimeout(() => {
        const browserStillActive = document.visibilityState === "visible" && document.hasFocus();
        clearDesktopWhatsappAttempt(false);
        if (browserStillActive) {
          setDesktopWhatsappFallback({
            encodedText: encodedShareText,
            choiceKey: shareKey,
            payloadSnapshot: payload,
          });
        }
      }, 8200);

      const finalizer = window.setTimeout(() => {
        clearDesktopWhatsappAttempt();
      }, 18000);

      desktopWhatsappRef.current = {
        timer: fallbackTimer,
        finalizer,
        handleVisibilityChange,
        handleBlur,
        handleFocus,
      };

      let primaryAttempted = false;
      try {
        window.location.href = whatsappPrimaryLink;
        primaryAttempted = true;
      } catch (_error) {
        primaryAttempted = false;
      }

      if (!primaryAttempted) {
        const anchor = document.createElement("a");
        anchor.href = whatsappPrimaryLink;
        anchor.style.display = "none";
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      }

      const secondaryAnchor = document.createElement("a");
      secondaryAnchor.href = whatsappSecondaryLink;
      secondaryAnchor.style.display = "none";
      document.body.appendChild(secondaryAnchor);
      secondaryAnchor.click();
      document.body.removeChild(secondaryAnchor);

      window.setTimeout(() => {
        clearDesktopWhatsappAttempt();
      }, 18000);

      return;
    }

    window.open(shareHref, "_blank", "noopener,noreferrer");
  };

  const handlePlatformClick = (platformKey) => {
    if (!hasChoices) {
      setShowHint(true);
      return;
    }
    if (normalizedChoices.length === 1) {
      openShare(platformKey, normalizedChoices[0]);
      return;
    }
    setPendingPlatform(platformKey);
  };

  const handleChoiceSelect = (choiceKey) => {
    if (!pendingPlatform) return;
    openShare(pendingPlatform, choiceKey);
    setPendingPlatform(null);
  };

  useEffect(() => {
    if (!showHint) return undefined;
    const timer = window.setTimeout(() => setShowHint(false), 2400);
    return () => window.clearTimeout(timer);
  }, [showHint]);

  useEffect(() => {
    if (hasChoices) {
      setShowHint(false);
    }
  }, [hasChoices]);

  useEffect(() => {
    if (!copyFeedback) return undefined;
    const timer = window.setTimeout(() => setCopyFeedback(""), 2600);
    return () => window.clearTimeout(timer);
  }, [copyFeedback]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const existingImageUrls = new Set(
      Object.values(shareImages)
        .map((item) => absolutizeUrl(item?.image))
        .filter(Boolean)
    );

    const scan = () => {
      const nodes = Array.from(document.querySelectorAll("main img, article img, .home-container img"));
      const next = {};
      let idx = 1;

      for (const node of nodes) {
        const src = node.getAttribute("src") || "";
        if (!src || src.startsWith("data:") || src.startsWith("blob:")) continue;

        const abs = absolutizeUrl(src);
        if (!abs || existingImageUrls.has(abs)) continue;
        if (!abs.includes("/images/")) continue;

        const w = node.naturalWidth || node.width || 0;
        const h = node.naturalHeight || node.height || 0;
        if (w > 0 && h > 0 && (w < 240 || h < 140)) continue;

        const key = `auto-${idx}`;
        const alt = (node.getAttribute("alt") || "").trim();
        const matchedShareItem = shareItemImageIndex.get(abs);
        next[key] = {
          label: matchedShareItem?.label || alt || `Page image ${idx}`,
          image: abs,
          title: matchedShareItem?.title || document.title || "AheadTerra",
          description: matchedShareItem?.description || alt || "Shared from AheadTerra",
          slug: matchedShareItem?.slug,
        };
        idx += 1;
      }

      setDetectedImages(next);
    };

    const timer = window.setTimeout(scan, 700);
    let scanTimer = null;
    const observer = new MutationObserver(() => {
      if (scanTimer) {
        window.clearTimeout(scanTimer);
      }
      scanTimer = window.setTimeout(scan, 300);
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.clearTimeout(timer);
      if (scanTimer) {
        window.clearTimeout(scanTimer);
      }
      observer.disconnect();
    };
  }, [shareImages, shareItemImageIndex]);

  // Render the share bar into a fixed portal attached to document.body so
  // it remains fixed to the viewport and is not affected by transformed parents.
  const [portalEl, setPortalEl] = useState(null);

  useEffect(() => {
    if (mode === "inline") {
      return undefined;
    }
    const el = document.createElement("div");
    el.setAttribute("data-universal-share-root", "");

    // Mount into document.body as a full-viewport portal so fixed
    // children (like the backdrop) are positioned relative to the
    // viewport and won't be clipped by transformed/overflowing parents.
    Object.assign(el.style, {
      position: "fixed",
      inset: 0,
      zIndex: 1200,
      // Allow pointer events to pass through the portal container
      // so underlying page UI (like the signup reminder) remains clickable.
      pointerEvents: "none",
    });

    document.body.appendChild(el);

    setPortalEl(el);
    return () => {
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, [mode]);

  const content = (
    <div style={mode === "inline" ? styles.inlineWrapper : styles.wrapper}>
      {isCollapsed ? (
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          aria-label="Show social share options"
          style={styles.expandTabBtn}
        >
          Share
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setIsCollapsed(true)}
            aria-label="Hide social share options"
            style={styles.hideRailBtn}
          >
            Hide
          </button>
          <div style={styles.iconRow}>
            {sharePlatforms.map(({ key, label, color }) => (
              <button
                key={key}
                type="button"
                aria-label={`Share on ${label}`}
                aria-disabled={!hasChoices}
                style={{
                  ...styles.iconBtn,
                  backgroundColor: color,
                  padding: 0,
                  width: 36,
                  height: 36,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: hasChoices ? 1 : 0.4,
                  cursor: hasChoices ? "pointer" : "not-allowed",
                  pointerEvents: hasChoices ? "auto" : "auto",
                }}
                onClick={() => handlePlatformClick(key)}
              >
                {platformIcons[key]}
              </button>
            ))}
            <button
              type="button"
              aria-label="Copy link"
              title="Copy link"
              style={{
                ...styles.iconBtn,
                backgroundColor: '#6b7280',
                width: 36,
                height: 36,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onClick={() => {
                const first = normalizedChoices[0];
                const link = first ? resolveShareTargetUrl(allShareImages[first], first) : shareBaseUrl;
                attemptCopy(link, 'Link copied to clipboard.');
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M10.59 13.41a1 1 0 010-1.41L13.17 9.42a3 3 0 014.24 0 3 3 0 010 4.24l-1.83 1.83" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/><path d="M13.41 10.59a1 1 0 011.41 0L15.83 11a3 3 0 010 4.24l-1.83 1.83a3 3 0 01-4.24 0 3 3 0 010-4.24" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
          </div>
        </>
      )}

      {!isCollapsed && showHint && <span style={styles.hintText}>Draw a card to unlock sharing.</span>}
      {!isCollapsed && copyFeedback && <span style={styles.feedbackText}>{copyFeedback}</span>}
      {desktopWhatsappFallback && (
        <div style={styles.whatsappFallbackBox}>
          <span style={styles.whatsappFallbackMessage}>
            WhatsApp did not launch automatically. Choose “Try again” to relaunch the desktop app or “Open Web WhatsApp” instead.
          </span>
          <div style={styles.whatsappFallbackActions}>
            <button type="button" style={styles.fallbackActionBtn} onClick={handleRetryDesktopWhatsapp}>
              Try again
            </button>
            <button type="button" style={styles.fallbackActionBtn} onClick={handleOpenWebWhatsapp}>
              Open Web WhatsApp
            </button>
            <button type="button" style={styles.dismissFallbackBtn} onClick={() => setDesktopWhatsappFallback(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {pendingPlatform && (
        <div style={styles.backdrop} onClick={() => setPendingPlatform(null)}>
          <div
            style={styles.modal}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close share dialog"
              onClick={() => setPendingPlatform(null)}
              style={styles.modalCloseBtn}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <h4 style={{ marginBottom: 12, marginTop: 0 }}>
              Choose what to share on {platformMeta[pendingPlatform].label}
            </h4>
            <p style={{ marginTop: 0, marginBottom: 14, fontSize: 13, color: "#475569" }}>
              Pick an image, then click Share so users clearly know the next step.
            </p>
            <div style={styles.choiceGrid}>
              {normalizedChoices.map((choiceKey) => {
                const data = allShareImages[choiceKey];
                const resolvedLink = resolveShareTargetUrl(data, choiceKey);
                return (
                  <div key={choiceKey} style={styles.choiceCard}>
                    <button
                      type="button"
                      style={styles.choiceTrigger}
                      onClick={() => handleChoiceSelect(choiceKey)}
                    >
                      <img
                        src={data.image}
                        alt={data.label || data.title}
                        style={styles.choiceImage}
                      />
                      {data.label && (
                        <span style={styles.choiceLabel}>{data.label}</span>
                      )}
                    </button>
                    <button
                      type="button"
                      style={styles.copyButton}
                      onClick={() => handleChoiceSelect(choiceKey)}
                    >
                      Share
                    </button>
                    <button
                      type="button"
                      style={styles.copyLinkButton}
                      onClick={() => {
                        attemptCopy(resolvedLink, 'Link copied to clipboard.');
                      }}
                    >
                      Copy link
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (mode === "inline") {
    return content;
  }

  if (portalEl) {
    return createPortal(content, portalEl);
  }

  return content;
}

const styles = {
  wrapper: {
    position: "fixed",
    right: 12,
    top: "55%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 6,
    pointerEvents: "auto",
    zIndex: 1250,
  },
  inlineWrapper: {
    position: "relative",
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 6,
    pointerEvents: "auto",
    zIndex: 1,
  },
  iconRow: { display: "flex", flexDirection: "column", gap: 6, justifyContent: "center", alignItems: "center" },
  hideRailBtn: {
    border: "1px solid #cbd5e1",
    background: "#0f172a",
    color: "#ffffff",
    borderRadius: 999,
    padding: "5px 10px",
    fontSize: 11,
    fontWeight: 700,
    cursor: "pointer",
  },
  expandTabBtn: {
    border: "1px solid #cbd5e1",
    background: "#0f172a",
    color: "#ffffff",
    borderRadius: 999,
    padding: "7px 12px",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 10px 24px rgba(15, 23, 42, 0.25)",
  },
  iconBtn: {
    border: "none",
    color: "#fff",
    fontWeight: 700,
    borderRadius: 6,
    padding: "6px 10px",
    fontSize: 12,
  },
  hintText: { fontSize: 12, color: "#64748b" },
  feedbackText: { fontSize: 12, color: "#059669" },
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(9,20,40,0.35)",
    zIndex: 2000,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  modal: {
    position: "relative",
    width: "min(520px, 100%)",
    maxHeight: "calc(100vh - 68px)",
    overflowY: "auto",
    background: "#fff",
    borderRadius: 12,
    padding: "38px 18px 18px 18px",
    boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
  },
  modalCloseBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 999,
    border: "1px solid #cbd5e1",
    background: "#fff",
    color: "#0f172a",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    boxShadow: "0 6px 14px rgba(15, 23, 42, 0.12)",
    zIndex: 1,
  },
  choiceGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: 12,
  },
  choiceCard: {
    border: "1px solid #d4dbe4",
    borderRadius: 10,
    padding: 10,
    background: "#f9fbff",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  choiceTrigger: {
    border: "none",
    background: "transparent",
    padding: 0,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    cursor: "pointer",
  },
  choiceImage: {
    width: "100%",
    height: 90,
    objectFit: "cover",
    borderRadius: 8,
    marginBottom: 6,
    background: "#fff",
  },
  choiceLabel: { fontSize: 13, color: "#1e3553", fontWeight: 600 },
  copyButton: {
    border: "1px solid #cbd5f5",
    background: "#edf2ff",
    color: "#1e3a8a",
    borderRadius: 999,
    padding: "6px 12px",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  },
  copyLinkButton: {
    border: "1px solid #d1d5db",
    background: "#fff",
    color: "#111827",
    borderRadius: 999,
    padding: "6px 12px",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  },
  whatsappFallbackBox: {
    marginTop: 6,
    padding: "10px 12px",
    borderRadius: 8,
    background: "#fef3c7",
    border: "1px solid #f59e0b",
    color: "#92400e",
    fontSize: 12,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    alignItems: "flex-start",
  },
  whatsappFallbackMessage: { fontWeight: 600, lineHeight: 1.4 },
  whatsappFallbackActions: { display: "flex", gap: 8, flexWrap: "wrap" },
  fallbackActionBtn: {
    border: "1px solid #f59e0b",
    background: "#fff7ed",
    color: "#b45309",
    borderRadius: 999,
    padding: "4px 10px",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  },
  dismissFallbackBtn: {
    border: "none",
    background: "transparent",
    color: "#92400e",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    textDecoration: "underline",
    padding: 0,
  },
};