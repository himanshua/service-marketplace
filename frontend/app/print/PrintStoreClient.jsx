"use client";

import { useEffect, useMemo, useState } from "react";

const sizes = [
  { id: "a5", label: "A5 (8 x 6 in)", noFrame: 170, frame: 250 },
  { id: "a5-large", label: "A5 Large (8 x 7 in)", noFrame: 190, frame: 280 },
  { id: "a4", label: "A4 (8.3 x 11.7 in)", noFrame: 220, frame: 320 },
  { id: "a3", label: "A3 (11.7 x 16.5 in)", noFrame: 300, frame: 420 },
  { id: "24x12", label: "24 x 12 in", noFrame: 360, frame: 500 },
  { id: "24x24", label: "24 x 24 in", noFrame: 450, frame: 650 },
  { id: "24x36", label: "24 x 36 in", noFrame: 650, frame: 900 },
  { id: "24x48", label: "24 x 48 in", noFrame: 850, frame: 1200 },
];

const paperTypes = [
  { id: "photo", label: "Photo paper", add: 0 },
  { id: "pp-vinyl", label: "PP vinyl", add: 60 },
];

const products = [
  {
    name: "Ganesha Blessing Print",
    theme: "Lord-first collection",
    description: "Elegant devotional artwork to begin your print catalog with blessings and premium framing.",
    image: "/images/Ganesha1.JPG",
    imageAlt: "Ganesha blessing print",
    imageFit: "cover",
    accent: "from-amber-400 via-orange-500 to-rose-500",
  },
  {
    name: "Aries Bright Red Rose",
    theme: "Zodiac rose theme",
    description: "Mesh / Aries in a bright red rose style for bold gifting and decor.",
    image: "/images/pflower1.jpg",
    imageAlt: "Bright red rose print",
    imageFit: "cover",
    accent: "from-red-500 via-rose-500 to-orange-400",
  },
  {
    name: "Taurus White Rose",
    theme: "Zodiac rose theme",
    description: "Vrishabha / Taurus with clean white rose styling for calm premium interiors.",
    image: "/images/pflower2.jpg",
    imageAlt: "White rose print",
    imageFit: "cover",
    accent: "from-slate-200 via-white to-emerald-200",
  },
  {
    name: "Golden Temple Rose Print",
    theme: "Spiritual rose theme",
    description: "A holy, warm visual that combines temple elegance with rose-based art direction.",
    image: "/images/pflower3.jpg",
    imageAlt: "Golden themed rose print",
    imageFit: "cover",
    accent: "from-amber-300 via-yellow-400 to-rose-500",
  },
  {
    name: "Rose Garden Bouquet",
    theme: "Floral collection",
    description: "Bouquet and garden inspired wall art with rose variations for home and gifting.",
    image: "/images/Golden%20Orchid.jpg",
    imageAlt: "Floral bouquet style print",
    imageFit: "cover",
    accent: "from-pink-400 via-rose-500 to-fuchsia-500",
  },
  {
    name: "Custom Photo Frame Print",
    theme: "Upload your own photo",
    description: "Upload family, deity, or personal photos and select frame / no-frame finishing.",
    image: "/images/womanreading.jpg",
    imageAlt: "Custom photo frame print",
    imageFit: "cover",
    accent: "from-blue-500 via-indigo-500 to-slate-800",
  },
];

const zodiacRoseMap = [
  ["Mesh (Aries)", "Bright Red Rose"],
  ["Vrishabha (Taurus)", "White Rose"],
  ["Mithun (Gemini)", "Peach or Multi-colored Rose"],
  ["Karka (Cancer)", "Pure White Rose"],
  ["Simha (Leo)", "Orange or Golden Rose"],
  ["Kanya (Virgo)", "Light Pink or Peach Rose"],
  ["Tula (Libra)", "Pink Rose"],
  ["Vrishchika (Scorpio)", "Dark Red or Maroon Rose"],
  ["Dhanu (Sagittarius)", "Yellow Rose"],
  ["Makar (Capricorn)", "Dark Purple or Blue Rose"],
  ["Kumbha (Aquarius)", "Blue or Lavender Rose"],
  ["Meen (Pisces)", "Yellow or Light Pink Rose"],
];

export default function PrintStoreClient() {
  const [selectedSize, setSelectedSize] = useState(sizes[0].id);
  const [selectedFrame, setSelectedFrame] = useState("no-frame");
  const [selectedPaper, setSelectedPaper] = useState("photo");
  const [selectedTheme, setSelectedTheme] = useState("ganesha");
  const [customName, setCustomName] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("No file selected");

  const sizeMeta = useMemo(() => sizes.find((item) => item.id === selectedSize) || sizes[0], [selectedSize]);
  const paperMeta = useMemo(() => paperTypes.find((item) => item.id === selectedPaper) || paperTypes[0], [selectedPaper]);

  const basePrice = selectedFrame === "frame" ? sizeMeta.frame : sizeMeta.noFrame;
  const totalPrice = basePrice + paperMeta.add;
  const whatsappUrl = useMemo(() => {
    const message = [
      `Hi AheadTerra, I want to order a print.`,
      `Theme: ${selectedTheme}`,
      `Size: ${sizeMeta.label}`,
      `Frame: ${selectedFrame === "frame" ? "With frame" : "No frame"}`,
      `Paper: ${paperMeta.label}`,
      customName ? `Name: ${customName}` : null,
      previewUrl ? `Custom upload: yes` : null,
      `Estimated price: ₹${totalPrice}`,
    ]
      .filter(Boolean)
      .join("\n");
    return `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;
  }, [customName, paperMeta.label, previewUrl, selectedFrame, selectedTheme, sizeMeta.label, totalPrice]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setFileName(file.name);
  };

  return (
    <main className="print-store-page">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">AheadTerra Print Studio</p>
          <h1>Browse Ganesha, rose, zodiac, and custom photo prints.</h1>
          <p className="lead">
            Browse ready-made catalog prints or upload your own image. Choose frame / no frame, photo paper or PP vinyl,
            and order your custom wall print for pickup or delivery.
          </p>
          <div className="hero-chips">
            <span>Devotional prints</span>
            <span>Floral collections</span>
            <span>Zodiac artwork</span>
            <span>Custom photo uploads</span>
          </div>
          <div className="hero-actions">
            <a href="#catalog">Browse catalog</a>
            <a href={whatsappUrl} target="_blank" rel="noreferrer">Order on WhatsApp</a>
          </div>
        </div>
        <div className="hero-panel">
          <div className="hero-card hero-card-primary">
            <p>Featured print</p>
            <h2>Ganesha Blessing Print</h2>
            <span>Devotional wall print available with frame or no-frame finish.</span>
          </div>
          <div className="hero-card hero-card-secondary">
            <p>Theme</p>
            <h2>Rose + Zodiac Collection</h2>
            <span>Choose from rose-themed zodiac designs across all signs.</span>
          </div>
        </div>
      </section>

      <section className="catalog-section">
        <div className="builder-head">
          <div>
            <p className="section-kicker">Catalog</p>
            <h2>Ready-made print products</h2>
          </div>
          <p>Browse the starter catalog before customizing size, frame, and paper.</p>
        </div>
        <div className="catalog-grid">
          {products.map((product) => (
            <article key={product.name} className="catalog-card">
              <div>
                <div className="catalog-photo-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={product.image} alt={product.imageAlt} loading="lazy" className="catalog-photo" />
                </div>
                <p>{product.theme}</p>
                <h3>{product.name}</h3>
                <span>{product.description}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="builder" id="catalog">
        <div className="builder-head">
          <div>
            <p className="section-kicker">Step 1</p>
            <h2>Choose a print, select size, and customize the finish</h2>
          </div>
          <p>
            Sizes: A5 (8 x 6), A5 Large (8 x 7), A4, A3, 24 x 12, 24 x 24, 24 x 36, 24 x 48.
          </p>
        </div>

        <div className="builder-grid">
          <div className="control-panel">
            <label>
              Print category
              <select value={selectedTheme} onChange={(event) => setSelectedTheme(event.target.value)}>
                <option value="ganesha">Ganesha Prints</option>
                <option value="rose">Rose Theme Prints</option>
                <option value="zodiac">Zodiac Rose Prints</option>
                <option value="custom">Custom Photo Upload</option>
              </select>
            </label>

            <label>
              Size
              <select value={selectedSize} onChange={(event) => setSelectedSize(event.target.value)}>
                {sizes.map((size) => (
                  <option key={size.id} value={size.id}>
                    {size.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Frame option
              <select value={selectedFrame} onChange={(event) => setSelectedFrame(event.target.value)}>
                <option value="no-frame">No frame</option>
                <option value="frame">With frame</option>
              </select>
            </label>

            <label>
              Paper type
              <select value={selectedPaper} onChange={(event) => setSelectedPaper(event.target.value)}>
                {paperTypes.map((paper) => (
                  <option key={paper.id} value={paper.id}>
                    {paper.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Your name or note
              <input
                type="text"
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
                placeholder="Optional: Gift note or name"
              />
            </label>

            <label>
              Upload your image
              <input type="file" accept="image/*" onChange={handleUpload} />
            </label>

            <div className="price-box">
              <p>Estimated price</p>
              <h3>₹{totalPrice}</h3>
              <span>
                {selectedFrame === "frame" ? "With frame" : "No frame"} • {paperMeta.label} • Preview with watermark,
                paid file without watermark
              </span>
            </div>

            <div className="action-row">
              <a href={whatsappUrl} target="_blank" rel="noreferrer">
                Order on WhatsApp
              </a>
              <a href="https://aheadterra.com/printing-services">More printing services</a>
            </div>
          </div>

          <div className="preview-panel">
            <div className="preview-frame">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Uploaded preview" />
              ) : (
                <div className="placeholder">
                  <strong>Upload preview</strong>
                  <span>Watermark preview can be shown here before print approval.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="zodiac-section">
        <div className="builder-head">
          <div>
            <p className="section-kicker">Rose zodiac theme</p>
            <h2>Rose color mapping for all zodiac signs</h2>
          </div>
          <p>Use this as a ready-made catalog for astrology wall prints.</p>
        </div>
        <div className="zodiac-grid">
          {zodiacRoseMap.map(([sign, rose]) => (
            <div key={sign} className="zodiac-card">
              <strong>{sign}</strong>
              <span>{rose}</span>
            </div>
          ))}
        </div>
      </section>

      <style>{`
        .print-store-page {
          min-height: 100vh;
          padding: 24px;
          background: radial-gradient(circle at top, #fff4f6 0, #f8fafc 38%, #eef2ff 100%);
          color: #0f172a;
        }
        .hero, .catalog-section, .builder, .zodiac-section {
          max-width: 1200px;
          margin: 0 auto 24px;
          background: rgba(255,255,255,0.92);
          border: 1px solid #e2e8f0;
          border-radius: 24px;
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
          overflow: hidden;
        }
        .hero {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 20px;
          padding: 24px;
        }
        .hero-copy h1, .builder-head h2 {
          margin: 0;
          font-size: clamp(30px, 4vw, 52px);
          line-height: 1.05;
        }
        .hero-copy .lead, .builder-head p {
          color: #475569;
          line-height: 1.7;
          margin: 12px 0 0;
        }
        .eyebrow, .section-kicker {
          margin: 0 0 10px;
          color: #b91c1c;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          font-size: 12px;
        }
        .hero-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 16px;
        }
        .hero-chips span {
          padding: 8px 12px;
          border-radius: 999px;
          background: #fff7ed;
          border: 1px solid #fed7aa;
          color: #9a3412;
          font-weight: 700;
          font-size: 13px;
        }
        .hero-actions, .action-row {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 18px;
        }
        .hero-actions a, .action-row a {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          border-radius: 12px;
          text-decoration: none;
          font-weight: 800;
          color: #fff;
          background: linear-gradient(135deg, #0f766e 0%, #7c3aed 100%);
          box-shadow: 0 10px 20px rgba(15, 118, 110, 0.2);
        }
        .action-row a:last-child {
          background: #fff;
          color: #0f172a;
          border: 1px solid #cbd5e1;
          box-shadow: none;
        }
        .hero-panel {
          display: grid;
          gap: 14px;
        }
        .hero-card {
          min-height: 160px;
          padding: 20px;
          border-radius: 20px;
          color: #fff;
          display: grid;
          align-content: end;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(7, 89, 133, 0.92));
        }
        .hero-card-secondary {
          background: linear-gradient(135deg, rgba(127, 29, 29, 0.95), rgba(190, 24, 93, 0.92));
        }
        .hero-card p { margin: 0 0 4px; opacity: 0.82; text-transform: uppercase; font-size: 12px; letter-spacing: 0.1em; }
        .hero-card h2 { margin: 0; font-size: 28px; }
        .hero-card span { margin-top: 8px; display: block; max-width: 32ch; line-height: 1.5; }
        .builder, .catalog-section, .zodiac-section { padding: 20px 24px 24px; }
        .builder-head {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          align-items: end;
          margin-bottom: 16px;
        }
        .builder-head p { margin: 0; max-width: 42ch; }
        .builder-grid {
          display: grid;
          grid-template-columns: 0.95fr 1.05fr;
          gap: 18px;
        }
        .control-panel, .preview-panel {
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 18px;
          padding: 16px;
        }
        .control-panel {
          display: grid;
          gap: 12px;
        }
        .control-panel label {
          display: grid;
          gap: 8px;
          font-size: 14px;
          font-weight: 700;
          color: #0f172a;
        }
        .control-panel select,
        .control-panel input[type="text"],
        .control-panel input[type="file"] {
          width: 100%;
          padding: 12px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          color: #0f172a;
        }
        .price-box {
          border-radius: 16px;
          padding: 14px;
          background: linear-gradient(135deg, #eff6ff, #fff7ed);
          border: 1px solid #bfdbfe;
        }
        .price-box p { margin: 0 0 4px; color: #334155; font-size: 13px; }
        .price-box h3 { margin: 0; font-size: 30px; color: #0f172a; }
        .price-box span { display: block; margin-top: 6px; color: #475569; font-size: 13px; line-height: 1.5; }
        .preview-frame {
          min-height: 320px;
          border-radius: 16px;
          overflow: hidden;
          border: 1px dashed #cbd5e1;
          background: linear-gradient(135deg, #0f172a, #111827);
          display: grid;
          place-items: center;
        }
        .preview-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .placeholder {
          padding: 20px;
          text-align: center;
          color: #e2e8f0;
        }
        .placeholder strong { display: block; font-size: 20px; margin-bottom: 8px; }
        .catalog-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 12px;
        }
        .catalog-card {
          display: grid;
          gap: 12px;
          align-items: start;
          padding: 12px;
          border-radius: 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
        }
        .catalog-photo-wrap {
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid #e2e8f0;
          background: #fff;
          aspect-ratio: 4 / 3;
          margin-bottom: 10px;
        }
        .catalog-photo {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .catalog-card p {
          margin: 0 0 4px;
          color: #b91c1c;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .catalog-card h3 {
          margin: 0 0 4px;
          font-size: 18px;
          color: #0f172a;
        }
        .catalog-card span {
          color: #475569;
          font-size: 13px;
          line-height: 1.5;
        }
        .catalog-list {
          margin-top: 14px;
          display: grid;
          gap: 10px;
        }
        .product-card {
          display: grid;
          grid-template-columns: 10px 1fr;
          gap: 12px;
          align-items: start;
          padding: 12px;
          border-radius: 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
        }
        .product-swatch {
          display: none;
        }
        .product-card p { margin: 0 0 4px; color: #b91c1c; font-size: 12px; font-weight: 700; text-transform: uppercase; }
        .product-card h3 { margin: 0 0 4px; font-size: 18px; color: #0f172a; }
        .product-card span { color: #475569; font-size: 13px; line-height: 1.5; }
        .zodiac-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
        }
        .zodiac-card {
          padding: 14px;
          border-radius: 16px;
          background: linear-gradient(135deg, #fff, #fff7ed);
          border: 1px solid #fed7aa;
        }
        .zodiac-card strong { display: block; color: #0f172a; margin-bottom: 6px; }
        .zodiac-card span { color: #7c2d12; line-height: 1.5; }
        @media (max-width: 900px) {
          .hero, .builder-grid, .builder-head { grid-template-columns: 1fr; }
          .hero { grid-template-columns: 1fr; }
        }
        @media (max-width: 640px) {
          .print-store-page { padding: 14px; }
          .hero, .builder, .zodiac-section { padding: 16px; }
          .hero-card h2 { font-size: 22px; }
        }
      `}</style>
    </main>
  );
}