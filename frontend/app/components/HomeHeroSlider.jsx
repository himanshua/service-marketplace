"use client";

import { useEffect, useMemo, useState } from "react";

const HERO_SLIDES = [
  {
    src: "/images/wiki/sports_steffi_agassi_wimbledon.jpg",
    alt: "Steffi Graf and Andre Agassi at Wimbledon 2009",
    caption: "Sports: Steffi and Andre",
    objectPosition: "center 0%",
    desktopObjectFit: "contain",
  },
  {
    src: "/images/wiki/sports_virat_anushka_mumbai.jpg",
    alt: "Virat Kohli and Anushka Sharma at a reception",
    caption: "Sports: Virat and Anushka",
    objectPosition: "center 0%",
  },
  {
    src: "/images/wiki/hollywood_priyanka_nick_oscars_2026.png",
    alt: "Priyanka Chopra and Nick Jonas at Oscars",
    caption: "Hollywood: Priyanka and Nick",
    objectPosition: "center 2%",
    desktopObjectFit: "contain",
  },
  {
    src: "/images/girljapan.png",
    alt: "Girl Japan relationship visual",
    caption: "Girl Japan",
    objectPosition: "center center",
  },
  {
    src: "/images/wiki/hollywood_vicky_katrina_diwali.jpg",
    alt: "Vicky Kaushal and Katrina Kaif at a Diwali event",
    caption: "Hollywood: Vicky and Katrina",
    objectPosition: "center 4%",
    desktopObjectPosition: "38% 4%",
  },
  {
    src: "/images/wiki/politics_kamala_doug_2024.jpg",
    alt: "Kamala Harris and Doug Emhoff traveling together",
    caption: "Politics: Kamala and Doug",
    objectPosition: "center 2%",
  },
  {
    src: "/images/wiki/politics_macron_brigitte_cropped.jpg",
    alt: "Emmanuel and Brigitte Macron in 2025",
    caption: "Politics: Macron and Brigitte",
    objectPosition: "center 2%",
    desktopObjectPosition: "50% 0%",
  },
];

export default function HomeHeroSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const totalSlides = HERO_SLIDES.length;

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % totalSlides);
    }, 20000);

    return () => window.clearInterval(timerId);
  }, [totalSlides]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 760px)");
    const syncViewport = () => setIsMobile(mediaQuery.matches);
    syncViewport();

    mediaQuery.addEventListener("change", syncViewport);
    return () => mediaQuery.removeEventListener("change", syncViewport);
  }, []);

  const activeSlide = useMemo(() => HERO_SLIDES[activeIndex], [activeIndex]);
  const showPreviousSlide = (event) => {
    event.stopPropagation();
    setActiveIndex((current) => (current - 1 + totalSlides) % totalSlides);
  };
  const showNextSlide = (event) => {
    event.stopPropagation();
    setActiveIndex((current) => (current + 1) % totalSlides);
  };

  return (
    <div
      aria-label="International celebrity slider"
      onClick={() => setActiveIndex((current) => (current + 1) % totalSlides)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setActiveIndex((current) => (current + 1) % totalSlides);
        }
      }}
      title="Click image to switch"
      style={{
        position: "relative",
        width: "100%",
        minHeight: "clamp(320px, 48vw, 520px)",
        height: "100%",
        overflow: "hidden",
        background: "linear-gradient(180deg, #e8f4dc 0%, #dff0d2 100%)",
        cursor: "pointer",
      }}
    >
      {HERO_SLIDES.map((slide, index) => {
        const isActive = index === activeIndex;

        return (
          <img
            key={`hero-slide-${index}`}
            src={slide.src}
            alt={slide.alt}
            loading={index === 0 ? "eager" : "lazy"}
            decoding="async"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit:
                !isMobile
                  ? slide.desktopObjectFit || "contain"
                  : "cover",
              objectPosition:
                !isMobile && slide.desktopObjectPosition
                  ? slide.desktopObjectPosition
                  : slide.objectPosition,
              zIndex: isActive ? 2 : 1,
              pointerEvents: isActive ? "auto" : "none",
              cursor: isActive ? "zoom-in" : "default",
              opacity: isActive ? 1 : 0,
              transform: isActive ? "scale(1)" : "scale(1.01)",
              transition: "opacity 700ms ease, transform 700ms ease",
            }}
          />
        );
      })}

      <button
        type="button"
        onClick={showPreviousSlide}
        aria-label="Show previous image"
        title="Previous image"
        style={arrowButtonStyle("left", isMobile)}
      >
        {"‹"}
      </button>

      <div
        aria-label="Slider controls"
        onClick={(event) => event.stopPropagation()}
        style={{
          position: "absolute",
          top: isMobile ? 10 : 14,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 6,
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 6 : 8,
          maxWidth: "min(calc(100% - 112px), 760px)",
          padding: isMobile ? "6px 8px" : "8px 10px",
          borderRadius: 18,
          background: "rgba(255, 255, 255, 0.9)",
          border: "1px solid rgba(219, 225, 234, 0.96)",
          boxShadow: "0 10px 24px rgba(15, 23, 42, 0.14)",
          backdropFilter: "blur(6px)",
          overflowX: "auto",
        }}
      >
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === activeIndex;

          return (
            <button
              key={`${slide.src}-thumb`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show slide ${index + 1}: ${slide.caption}`}
              aria-pressed={isActive}
              style={{
                flex: "0 0 auto",
                width: isMobile ? 44 : 54,
                height: isMobile ? 44 : 54,
                padding: 0,
                borderRadius: 12,
                border: isActive ? "2px solid #111827" : "1px solid #d1d5db",
                cursor: "pointer",
                background: "#fff",
                boxShadow: isActive ? "0 0 0 3px rgba(17, 24, 39, 0.12)" : "0 1px 2px rgba(15, 23, 42, 0.08)",
                overflow: "hidden",
              }}
            >
              <img
                src={slide.src}
                alt={slide.alt}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={showNextSlide}
        aria-label="Show next image"
        title="Next image"
        style={arrowButtonStyle("right", isMobile)}
      >
        {"›"}
      </button>

      <div
        style={{
          position: "absolute",
          left: 12,
          bottom: 12,
          background: "rgba(255, 255, 255, 0.92)",
          color: "#111827",
          border: "1px solid #dbe1ea",
          borderRadius: 999,
          padding: "6px 10px",
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: 0.2,
          backdropFilter: "blur(4px)",
          zIndex: 5,
          whiteSpace: "nowrap",
        }}
      >
        {activeSlide.caption}
      </div>
    </div>
  );
}

function arrowButtonStyle(side, isMobile) {
  return {
    position: "absolute",
    top: isMobile ? 14 : 18,
    [side]: isMobile ? 10 : 14,
    zIndex: 7,
    width: isMobile ? 42 : 50,
    height: isMobile ? 42 : 50,
    borderRadius: "50%",
    border: "1px solid rgba(209, 213, 219, 0.96)",
    background: "rgba(255, 255, 255, 0.96)",
    color: "#111827",
    cursor: "pointer",
    fontSize: isMobile ? 26 : 32,
    lineHeight: 1,
    paddingBottom: isMobile ? 2 : 4,
    boxShadow: "0 8px 20px rgba(15, 23, 42, 0.16)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  };
}
