import { notFound } from "next/navigation";

const protectedPrintImages = new Set([
  "/images/Ganesha1.JPG",
  "/images/aries-red-rose.png",
  "/images/taurus-white-rose-ai.jpg",
  "/images/gemini-peach-multicolor-rose-ai.jpg",
  "/images/cancer-pure-white-rose-ai.jpg",
  "/images/leo-orange-golden-rose-ai.jpg",
  "/images/virgo-light-pink-peach-rose-ai.jpg",
  "/images/libra-pink-rose-ai.jpg",
  "/images/scorpio-dark-red-maroon-rose-ai.jpg",
  "/images/sagittarius-yellow-rose-ai.jpg",
  "/images/capricorn-dark-purple-blue-rose-ai.jpg",
  "/images/aquarius-blue-lavender-rose-ai.jpg",
  "/images/pisces-yellow-light-pink-rose-ai.jpg",
  "/images/pflower2.jpg",
  "/images/pflower3.jpg",
  "/images/Golden Orchid.jpg",
  "/images/womanreading.jpg",
  "/images/terraprintstudio1.png",
  "/images/terraprintstudio2.png",
  "/images/terraprintstudio3.png",
  "/images/terraprintstudio4.png",
  "/images/terraprintstudio5.png",
]);

export const metadata = {
  title: "AheadTerra Protected Print Preview",
  robots: { index: false, follow: false },
};

export default function ImagePreviewPage({ searchParams }) {
  const src = typeof searchParams?.src === "string" ? searchParams.src : "";
  const imageSrc = protectedPrintImages.has(src) ? src : "";

  if (!imageSrc) notFound();

  return (
    <main className="image-preview-page">
      <div className="preview-shell">
        <div className="preview-frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageSrc} alt="AheadTerra protected print preview" />
          <div className="watermark" aria-hidden="true">
            <strong>AHEADTERRA</strong>
            <span>aheadterra.com</span>
          </div>
        </div>
      </div>

      <style>{`
        .image-preview-page {
          min-height: 100vh;
          margin: 0;
          padding: 20px;
          display: grid;
          place-items: center;
          background: #0f172a;
        }
        .preview-shell {
          width: min(1120px, 100%);
        }
        .preview-frame {
          position: relative;
          overflow: hidden;
          border-radius: 18px;
          background: #020617;
          box-shadow: 0 24px 80px rgba(0, 0, 0, 0.42);
        }
        .preview-frame img {
          display: block;
          width: 100%;
          max-height: calc(100vh - 40px);
          object-fit: contain;
          background: #020617;
        }
        .watermark {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          pointer-events: none;
          background: linear-gradient(180deg, rgba(15, 23, 42, 0.03), rgba(15, 23, 42, 0.24));
        }
        .watermark strong {
          color: rgba(255,255,255,0.72);
          font-size: clamp(42px, 9vw, 120px);
          font-weight: 950;
          letter-spacing: 0.12em;
          text-shadow: 0 4px 18px rgba(0, 0, 0, 0.6);
          transform: rotate(-15deg);
        }
        .watermark span {
          position: absolute;
          right: 18px;
          bottom: 18px;
          padding: 8px 12px;
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.76);
          color: #fff;
          font: 900 12px/1.2 Arial, sans-serif;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
      `}</style>
    </main>
  );
}