"use client";

import { useEffect, useMemo, useState } from "react";

const HERO_SLIDES = [
  {
    src: "/images/wiki/obama_family_with_kids_2015.jpg",
    alt: "Obama family with kids",
    caption: "Obama family",
    objectPosition: "center 35%",
  },
  {
    src: "/images/wiki/patrick_mahomes_brittany_matthews.jpg",
    alt: "Patrick Mahomes with Brittany Matthews",
    caption: "Patrick Mahomes and Brittany",
    objectPosition: "center 30%",
  },
  {
    src: "/images/wiki/jennifer_lawrence_2016.jpg",
    alt: "Jennifer Lawrence at a premiere event",
    caption: "Jennifer Lawrence",
    objectPosition: "center 20%",
  },
  {
    src: "/images/wiki/sydney_sweeney_2019.jpg",
    alt: "Sydney Sweeney on a red carpet",
    caption: "Sydney Sweeney",
    objectPosition: "center 24%",
  },
  {
    src: "/images/wiki/lionel_messi_florent_torchut.jpg",
    alt: "Lionel Messi portrait",
    caption: "Lionel Messi",
    objectPosition: "center 18%",
  },
  {
    src: "/images/wiki/john_and_jacqueline_kennedy_27_march_1963.jpg",
    alt: "John and Jacqueline Kennedy",
    caption: "John and Jacqueline Kennedy",
    objectPosition: "center 30%",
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
        background:
          "radial-gradient(circle at 20% 20%, rgba(30, 64, 175, 0.32) 0%, rgba(15, 23, 42, 0) 45%), radial-gradient(circle at 80% 80%, rgba(217, 119, 6, 0.24) 0%, rgba(15, 23, 42, 0) 46%), #0f172a",
      }}
    >
      {HERO_SLIDES.map((slide, index) => {
        const isActive = index === activeIndex;

        return (
          <img
            key={slide.src}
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
