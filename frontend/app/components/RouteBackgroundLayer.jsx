"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";

const BACKGROUND_IMAGES = [
  "/images/pflower.jpg",
  "/images/pflower1.jpg",
  "/images/pflower2.jpg",
  "/images/pflower3.jpg",
  "/images/pd.jpg",
  "/images/pd1.jpg",
  "/images/pgold.avif",
];

function hashPath(pathname) {
  let hash = 0;
  for (let i = 0; i < pathname.length; i += 1) {
    hash = (hash * 31 + pathname.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export default function RouteBackgroundLayer() {
  const pathname = usePathname() || "/";

  const selectedImage = useMemo(() => {
    const index = hashPath(pathname) % BACKGROUND_IMAGES.length;
    return BACKGROUND_IMAGES[index];
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        backgroundColor: "#993333",
        backgroundImage: `url('${selectedImage}')`,
        backgroundRepeat: "repeat",
        backgroundPosition: "top left",
        backgroundSize: "auto",
      }}
    />
  );
}
