"use client";

import { useEffect } from "react";

const FALLBACK_SRC = "/images/Himanshu-Tiwari.png";

export default function ImageFallbackGuard() {
  useEffect(() => {
    function handleImageError(event) {
      const target = event.target;
      if (!target || target.tagName !== "IMG") return;
      if (target.dataset.fallbackApplied === "1") return;

      target.dataset.fallbackApplied = "1";
      target.src = FALLBACK_SRC;
    }

    // Capture image load errors from anywhere in the document.
    document.addEventListener("error", handleImageError, true);
    return () => {
      document.removeEventListener("error", handleImageError, true);
    };
  }, []);

  return null;
}
