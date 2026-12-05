"use client";

import { useMemo, useEffect } from "react";
import { usePathname } from "next/navigation";

const BACKGROUND_IMAGES = [
  "/images/pbpl.jpg",
  "/images/pgold.avif",
  "/images/pflower.jpg",
  "/images/pflower1.jpg",
  "/images/pflower2.jpg",
  "/images/pflower3.jpg",
  "/images/pd.jpg",
  "/images/pd1.jpg",
  "/images/pd2.jpg",
  "/images/pd3.jpg",
  "/images/pd4.jpg",
  "/images/pd5.jpg",
  "/images/pd6.jpg",
  "/images/pd7.jpg",
  "/images/pd8.jpg",
  "/images/pd9.jpg",
  "/images/pd10.jpg",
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

  useEffect(() => {
    if (pathname === "/destinations" || pathname.startsWith("/destinations/")) {
      document.body.style.backgroundColor = "#ffffff";
      document.body.style.backgroundImage = "none";
      document.body.style.backgroundRepeat = "no-repeat";
      document.body.style.backgroundPosition = "top left";
      document.body.style.backgroundSize = "cover";
      document.body.style.backgroundAttachment = "scroll";
      return () => {
        document.body.style.backgroundImage = "";
        document.body.style.backgroundColor = "";
      };
    }

    document.body.style.backgroundColor = "#993333";
    document.body.style.backgroundImage = `url('${selectedImage}')`;
    document.body.style.backgroundRepeat = "repeat";
    document.body.style.backgroundPosition = "top left";
    document.body.style.backgroundSize = "auto";
    document.body.style.backgroundAttachment = "scroll";
    return () => {
      document.body.style.backgroundImage = "";
      document.body.style.backgroundColor = "";
    };
  }, [selectedImage]);

  return null;
}
