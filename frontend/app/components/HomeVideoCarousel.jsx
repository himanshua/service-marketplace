"use client";

import { useEffect, useMemo, useState } from "react";

export default function HomeVideoCarousel({ videos = [], items, label = "Video slideshow" }) {
  const mediaItems = items || videos.map((video) => ({ ...video, kind: "video" }));
  const [activeIndex, setActiveIndex] = useState(0);
  const totalVideos = mediaItems.length;

  useEffect(() => {
    if (totalVideos < 2) return;

    const timerId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % totalVideos);
    }, 22000);

    return () => window.clearInterval(timerId);
  }, [totalVideos]);

  const activeVideo = useMemo(() => mediaItems[activeIndex], [activeIndex, mediaItems]);

  if (!mediaItems.length) return null;

  return (
    <div
      aria-label={label}
      style={{
        position: "relative",
        width: "100%",
        minHeight: "clamp(240px, 40vw, 420px)",
        overflow: "hidden",
        borderRadius: 12,
        border: "1px solid #bfdbfe",
        background: "linear-gradient(180deg, #0f172a 0%, #111827 100%)",
      }}
    >
      {mediaItems.map((video, index) => {
        const isActive = index === activeIndex;

        if (video.kind === "iframe") {
          return (
            <iframe
              key={`${video.src}-${index}`}
              src={video.src}
              title={video.title || video.caption || "Video slideshow item"}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              aria-hidden={!isActive}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                border: 0,
                opacity: isActive ? 1 : 0,
                pointerEvents: isActive ? "auto" : "none",
                transition: "opacity 500ms ease",
                background: "#0f172a",
              }}
            />
          );
        }

        return (
          <video
            key={`${video.src}-${index}`}
            controls
            preload="metadata"
            playsInline
            aria-hidden={!isActive}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              objectPosition: "center center",
              opacity: isActive ? 1 : 0,
              pointerEvents: isActive ? "auto" : "none",
              transition: "opacity 500ms ease",
              background: "#0f172a",
            }}
          >
            <source src={video.src} type="video/mp4" />
            Your browser does not support HTML video.
          </video>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 12,
          bottom: 12,
          background: "rgba(255, 255, 255, 0.92)",
          color: "#111827",
          border: "1px solid #dbe1ea",
          borderRadius: 12,
          padding: "7px 10px",
          backdropFilter: "blur(4px)",
          zIndex: 5,
          maxWidth: "min(84%, 620px)",
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.2 }}>{activeVideo?.caption}</div>
        {activeVideo?.detail ? (
          <div style={{ marginTop: 2, fontSize: 11.5, lineHeight: 1.4, color: "#4b5563", fontWeight: 500 }}>
            {activeVideo.detail}
          </div>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => setActiveIndex((activeIndex - 1 + totalVideos) % totalVideos)}
        aria-label="Show previous video"
        style={arrowButtonStyle("left")}
      >
        {"‹"}
      </button>
      <button
        type="button"
        onClick={() => setActiveIndex((activeIndex + 1) % totalVideos)}
        aria-label="Show next video"
        style={arrowButtonStyle("right")}
      >
        {"›"}
      </button>

      <div
        aria-label="Video carousel controls"
        style={{
          position: "absolute",
          right: 12,
          bottom: 12,
          zIndex: 5,
          display: "flex",
          gap: 8,
          padding: "7px 10px",
          borderRadius: 999,
          background: "rgba(255, 255, 255, 0.92)",
          border: "1px solid #dbe1ea",
          backdropFilter: "blur(4px)",
        }}
      >
        {mediaItems.map((video, index) => {
          const isActive = index === activeIndex;

          return (
            <button
              key={`${video.src}-dot`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show video ${index + 1}: ${video.caption}`}
              aria-pressed={isActive}
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                border: "none",
                cursor: "pointer",
                background: isActive ? "#0f9d58" : "#cbd5e1",
                boxShadow: isActive ? "0 0 0 2px rgba(15, 157, 88, 0.18)" : "none",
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
    border: "1px solid #dbe1ea",
    background: "rgba(255, 255, 255, 0.94)",
    color: "#111827",
    cursor: "pointer",
    fontSize: 20,
    lineHeight: 1,
    paddingBottom: 2,
  };
}