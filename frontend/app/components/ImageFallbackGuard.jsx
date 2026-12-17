"use client";

import { useEffect, useState } from "react";

const FALLBACK_SRC = "/images/Himanshu-Tiwari.png";

export default function ImageFallbackGuard() {
  const [lightboxImage, setLightboxImage] = useState(null);

  useEffect(() => {
    function handleImageError(event) {
      const target = event.target;
      if (!target || target.tagName !== "IMG") return;
      if (target.dataset.cmsImage === "1") return;
      if (target.dataset.fallbackApplied === "1") return;

      target.dataset.fallbackApplied = "1";
      target.src = FALLBACK_SRC;
    }

    function handleImageClick(event) {
      const target = event.target;
      if (!target || target.tagName !== "IMG") return;
      if (target.closest("[data-no-lightbox='1']")) return;

      const src = target.currentSrc || target.src;
      if (!src) return;

      setLightboxImage({
        src,
        alt: target.alt || "Image preview",
      });
    }

    // Capture image load errors from anywhere in the document.
    document.addEventListener("error", handleImageError, true);
    document.addEventListener("click", handleImageClick, true);
    return () => {
      document.removeEventListener("error", handleImageError, true);
      document.removeEventListener("click", handleImageClick, true);
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") setLightboxImage(null);
    }

    if (lightboxImage) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        document.removeEventListener("keydown", handleKeyDown);
      };
    }

    return undefined;
  }, [lightboxImage]);

  return (
    <>
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.88)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            zIndex: 10000,
            cursor: "zoom-out",
          }}
        >
          <img
            src={lightboxImage.src}
            alt={lightboxImage.alt}
            onClick={(event) => event.stopPropagation()}
            style={{
              maxWidth: "94vw",
              maxHeight: "94vh",
              borderRadius: 12,
              boxShadow: "0 14px 44px rgba(0,0,0,0.5)",
              cursor: "default",
            }}
          />
        </div>
      )}
    </>
  );
}
