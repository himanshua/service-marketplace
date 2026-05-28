"use client";

import { useEffect, useMemo, useState } from "react";

const HERO_SLIDES = [
  {
    src: "/images/wiki/sports_steffi_agassi_wimbledon.jpg",
    alt: "Steffi Graf and Andre Agassi at Wimbledon 2009",
    caption: "Sports: Steffi and Andre",
    objectPosition: "center 20%",
  },
  {
    src: "/images/wiki/sports_virat_anushka_mumbai.jpg",
    alt: "Virat Kohli and Anushka Sharma at a reception",
    caption: "Sports: Virat and Anushka",
    objectPosition: "center 24%",
  },
  {
    src: "/images/wiki/hollywood_priyanka_nick_oscars_2026.png",
    alt: "Priyanka Chopra and Nick Jonas at Oscars",
    caption: "Hollywood: Priyanka and Nick",
    objectPosition: "center 28%",
  },
  {
    src: "/images/wiki/hollywood_vicky_katrina_diwali.jpg",
    alt: "Vicky Kaushal and Katrina Kaif at a Diwali event",
    caption: "Hollywood: Vicky and Katrina",
    objectPosition: "center 30%",
  },
  {
    src: "/images/wiki/politics_kamala_doug_2024.jpg",
    alt: "Kamala Harris and Doug Emhoff traveling together",
    caption: "Politics: Kamala and Doug",
    objectPosition: "center 25%",
  },
  {
    src: "/images/wiki/politics_macron_brigitte_cropped.jpg",
    alt: "Emmanuel and Brigitte Macron in 2025",
    caption: "Politics: Macron and Brigitte",
    objectPosition: "center 22%",
  },
];

export default function HomeHeroSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const totalSlides = HERO_SLIDES.length;

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % totalSlides);
    }, 20000);

    return () => window.clearInterval(timerId);
  }, [totalSlides]);

  const activeSlide = useMemo(() => HERO_SLIDES[activeIndex], [activeIndex]);

  return (
    <div
      aria-label="International celebrity slider"
      style={{
        position: "relative",
        width: "100%",
        minHeight: "clamp(320px, 78vw, 460px)",
        height: "100%",
        overflow: "hidden",
        background:
          "radial-gradient(circle at 20% 20%, rgba(30, 64, 175, 0.32) 0%, rgba(15, 23, 42, 0) 45%), radial-gradient(circle at 80% 80%, rgba(217, 119, 6, 0.24) 0%, rgba(15, 23, 42, 0) 46%), #0f172a",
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
              objectFit: "contain",
              objectPosition: slide.objectPosition,
              zIndex: isActive ? 2 : 1,
              pointerEvents: "none",
              opacity: isActive ? 1 : 0,
              transform: isActive ? "scale(1)" : "scale(1.01)",
              transition: "opacity 700ms ease, transform 700ms ease",
            }}
          />
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 12,
          bottom: 12,
          background: "rgba(15, 23, 42, 0.58)",
          color: "#f8fafc",
          border: "1px solid rgba(255, 255, 255, 0.26)",
          borderRadius: 999,
          padding: "6px 10px",
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: 0.2,
          backdropFilter: "blur(4px)",
          zIndex: 5,
        }}
      >
        {activeSlide.caption}
      </div>

      <button
        type="button"
        onClick={() => setActiveIndex((activeIndex - 1 + totalSlides) % totalSlides)}
        aria-label="Show previous image"
        style={arrowButtonStyle("left")}
      >
        {"<"}
      </button>
      <button
        type="button"
        onClick={() => setActiveIndex((activeIndex + 1) % totalSlides)}
        aria-label="Show next image"
        style={arrowButtonStyle("right")}
      >
        {">"}
      </button>

      <div
        aria-label="Slider controls"
        style={{
          position: "absolute",
          right: 12,
          bottom: 12,
          zIndex: 5,
          display: "flex",
          gap: 8,
          padding: "7px 10px",
          borderRadius: 999,
          background: "rgba(15, 23, 42, 0.58)",
          border: "1px solid rgba(255, 255, 255, 0.24)",
          backdropFilter: "blur(4px)",
        }}
      >
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === activeIndex;

          return (
            <button
              key={`${slide.src}-dot`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show slide ${index + 1}: ${slide.caption}`}
              aria-pressed={isActive}
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                border: "none",
                cursor: "pointer",
                background: isActive ? "#fde68a" : "rgba(255, 255, 255, 0.62)",
                boxShadow: isActive ? "0 0 0 2px rgba(245, 158, 11, 0.65)" : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

function arrowButtonStyle(side) {
  return {
    position: "absolute",
    top: "50%",
    [side]: 10,
    zIndex: 5,
    transform: "translateY(-50%)",
    width: 34,
    height: 34,
    borderRadius: "50%",
    border: "1px solid rgba(255, 255, 255, 0.32)",
    background: "rgba(15, 23, 42, 0.55)",
    color: "#f8fafc",
    cursor: "pointer",
    fontSize: 20,
    lineHeight: 1,
    paddingBottom: 2,
  };
}
