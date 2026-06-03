"use client";

import { useEffect, useState } from "react";

const LOVE_STEP_SLIDES = [
  {
    src: "/images/Girl.png",
    alt: "Relationship vision visual one",
    caption: "New Attraction",
  },
  {
    src: "/images/Boy.png",
    alt: "Relationship vision visual two",
    caption: "Past Love",
  },
  {
    src: "/images/girljapan.png",
    alt: "Soulmate relationship visual",
    caption: "Soulmate Potential",
  },
  {
    src: "/images/boy1.png",
    alt: "Relationship vision visual four",
    caption: "New Beginning",
  },
  {
    src: "/images/boy2.png",
    alt: "Relationship vision visual five",
    caption: "Deep Connection",
  },
];

export default function LoveStepHeroSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const totalSlides = LOVE_STEP_SLIDES.length;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    setIsMobile(mq.matches);
    const handler = (e) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % totalSlides);
    }, 4000);

    return () => window.clearInterval(timerId);
  }, [totalSlides]);

  return (
    <div
      aria-label="Love step hero slider"
      onClick={() => setActiveIndex((current) => (current + 1) % totalSlides)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setActiveIndex((current) => (current + 1) % totalSlides);
        }
      }}
      style={{
        position: "relative",
        height: isMobile ? "clamp(320px, 100vw, 480px)" : "clamp(360px, 52vw, 600px)",
        borderRadius: 18,
        overflow: "hidden",
        border: "1px solid #dbeafe",
        background: "#111827",
        boxShadow: "0 10px 24px rgba(15, 23, 42, 0.22)",
        margin: "0 0 12px",
        cursor: "pointer",
      }}
    >
      {LOVE_STEP_SLIDES.map((slide, index) => {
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
              objectFit: isMobile ? "contain" : "cover",
              objectPosition: "center center",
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
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(15,23,42,0.34) 0%, rgba(15,23,42,0.1) 25%, rgba(15,23,42,0.08) 70%, rgba(15,23,42,0.34) 100%)",
        }}
      />

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setActiveIndex((current) => (current - 1 + totalSlides) % totalSlides);
        }}
        aria-label="Show previous landing image"
        style={arrowButtonStyle("left")}
      >
        {"‹"}
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setActiveIndex((current) => (current + 1) % totalSlides);
        }}
        aria-label="Show next landing image"
        style={arrowButtonStyle("right")}
      >
        {"›"}
      </button>

      <div
        style={{
          position: "absolute",
          top: 14,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 6,
          background: "rgba(255, 255, 255, 0.92)",
          color: "#111827",
          border: "1px solid rgba(219, 225, 234, 0.96)",
          borderRadius: 999,
          padding: "7px 12px",
          fontSize: 12,
          fontWeight: 800,
          letterSpacing: 0.2,
          boxShadow: "0 8px 18px rgba(15, 23, 42, 0.14)",
          whiteSpace: "nowrap",
        }}
      >
        {LOVE_STEP_SLIDES[activeIndex]?.caption}
      </div>

      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: 14,
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          width: "min(96%, 820px)",
          padding: "7px 12px",
          borderRadius: 999,
          border: "1px solid #bfdbfe",
          background: "rgba(255, 255, 255, 0.9)",
          boxShadow: "0 4px 14px rgba(15, 23, 42, 0.16)",
          overflow: "hidden",
        }}
      >
        <img src="/images/default-avatar0.png" alt="You" style={{ width: 22, height: 22, borderRadius: "50%", objectFit: "cover" }} />
        <div style={{ whiteSpace: "nowrap", color: "#0f172a", fontSize: 11, fontWeight: 800, lineHeight: 1, animation: "loveStepTicker 20s linear infinite" }}>
          Past Love • New Attraction • Soulmate Potential • BPHS + D1/D9 Compatibility Guidance
        </div>
      </div>

      <style>{`
        @keyframes loveStepTicker {
          0% { transform: translateX(6%); }
          100% { transform: translateX(-68%); }
        }
        @media (max-width: 760px) {
          @keyframes loveStepTicker {
            0% { transform: translateX(10%); }
            100% { transform: translateX(-82%); }
          }
        }
      `}</style>
    </div>
  );
}

function arrowButtonStyle(side) {
  return {
    position: "absolute",
    top: "50%",
    [side]: 14,
    zIndex: 7,
    transform: "translateY(-50%)",
    width: 52,
    height: 52,
    borderRadius: "50%",
    border: "1px solid rgba(209, 213, 219, 0.96)",
    background: "rgba(255, 255, 255, 0.96)",
    color: "#111827",
    cursor: "pointer",
    fontSize: 34,
    lineHeight: 1,
    paddingBottom: 4,
    boxShadow: "0 8px 20px rgba(15, 23, 42, 0.16)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  };
}