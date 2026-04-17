"use client";

import "../globals.css";
import "../profile/profile.css";
import UniversalShareBar from "../components/UniversalShareBar";
import { HomeRow } from "../components/HomeRow";
import React, { useState } from "react";
import { shareItems } from "../share/data";

export default function Page16Client() {
  const shareChoices = ["16-house7-a", "16-house7-b", "16-house7-c"];
  const shareBaseUrl = "https://astro.aheadterra.com/7th-house-marriage-vedic-astrology";
  const sharePageBase = "https://aheadterra.com/share";
  const shareImages = {
    "16-house7-a": {
      label: "7th House – Saptam Bhava (Image 1)",
      image: "https://astro.aheadterra.com/images/saptam.jpg",
      description: "Partnerships, marriage, contracts, open enemies, public relationships.",
      slug: "saptam-bhava",
      url: sharePageBase + "/saptam-bhava",
    },
    "16-house7-b": {
      label: "7th House – Saptam Bhava (Image 2)",
      image: "https://astro.aheadterra.com/images/saptam1.jpeg",
      description: "Alternate illustration for Saptam Bhava — spouse, partners, public relations.",
      slug: "saptam-bhava-2",
      url: sharePageBase + "/saptam-bhava-2",
    },
    "16-house7-c": {
      label: "7th House Timing Framework (Image 3)",
      image: "https://astro.aheadterra.com/images/saptam3.jpeg",
      description: "Saptam Bhava timing framework: marriage windows, nodal triggers, and partnership outcomes.",
      slug: "saptam-bhava-timing-framework",
      url: sharePageBase + "/saptam-bhava-timing-framework",
    },
  };

  const [selected, setSelected] = useState("16-house7-a");

  // --- small helpers (copied from 6th-house file) ---
  async function fetchFileFromUrl(url, name) {
    const res = await fetch(url);
    const blob = await res.blob();
    const ext = (url.split(".").pop() || "png").split("?")[0];
    return new File([blob], `${name}.${ext}`, { type: blob.type });
  }

  async function shareSelected() {
    try {
      const item = shareImages[selected];
      const file = await fetchFileFromUrl(item.image, selected);

      const slug =
        item.slug ||
        Object.keys(shareItems).find((k) => {
          const si = shareItems[k];
          return si && (si.image === item.image || (`https://aheadterra.com${si.image}`) === item.image);
        }) ||
        selected;

      const shareUrl = `${sharePageBase}/${encodeURIComponent(slug)}`;

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: item.label,
          text: item.description + "\n\n" + shareUrl,
          files: [file],
          url: shareUrl,
        });
        return;
      }

      window.open(shareUrl, "_blank", "noopener");
      return;
    } catch (e) {
      console.error(e);
    }

    window.open(shareImages[selected].image, "_blank", "noopener");
  }

  async function shareBoth() {
    try {
      const keys = Object.keys(shareImages);
      const files = await Promise.all(keys.map((k) => fetchFileFromUrl(shareImages[k].image, k)));

      const shareSlug = keys.map((k) => shareImages[k].slug || k).join("-");
      const shareUrl = `${sharePageBase}/${encodeURIComponent(shareSlug)}`;

      const shareText = `Saptam Bhava illustrations\n\n${shareUrl}`;

      if (navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          title: "7th House – Saptam Bhava (Images)",
          text: shareText,
          files,
          url: shareUrl,
        });
        return;
      }
    } catch (e) {
      console.error(e);
    }
    const fallbackKeys = Object.keys(shareImages);
    const fallbackSlugs = fallbackKeys.map((k) => shareImages[k].slug || k).join(",");
    window.open(`${sharePageBase}/${encodeURIComponent(fallbackSlugs)}`, "_blank", "noopener");
    fallbackKeys.forEach((k) => {
      const img = shareImages[k].image;
      if (img) window.open(img, "_blank", "noopener");
    });
  }
  // --- end helpers ---

  return (
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow
          id="house7-row-1"
          imgSrc="/images/saptam3.jpeg"
          imgAlt="Saptam Bhava image 1"
          imgStyle={{ height: 320, objectFit: "contain" }}
          leftColWidth={360}
        >
          <UniversalShareBar
            shareChoices={shareChoices}
            shareImages={shareImages}
            shareBaseUrl={shareBaseUrl}
          />
          <h1>7th House (Saptam Bhava) in Vedic Astrology</h1>
          <p>
            The 7th house governs marriage, partnerships, contracts, public dealings,
            business partners, and open enemies.
          </p>
          <p>
            It shows how you relate one-to-one in personal and professional life,
            and how you build or break committed alliances.
          </p>
        </HomeRow>

        <HomeRow
          id="house7-row-2"
          imgSrc="/images/saptam.jpg"
          imgAlt="Saptam Bhava image 2"
          imgStyle={{ height: 320, objectFit: "contain" }}
          leftColWidth={360}
        >
          <h2>Keywords & Concepts</h2>
          <ul>
            <li>Marriage and spouse</li>
            <li>Partnerships and contracts</li>
            <li>Business partners and clients</li>
            <li>Public relations and one-to-one dynamics</li>
            <li>Open enemies and direct conflicts</li>
            <li>Balance, justice, and cooperation</li>
          </ul>
          <h3>Practical Notes</h3>
          <p>
            Benefic influence in the 7th can support harmony and stable partnership outcomes.
            Malefic influence can create conflict, but also clarity, structure, and decisive outcomes.
          </p>
        </HomeRow>

        <HomeRow
          id="house7-row-3"
          imgSrc="/images/saptam1.jpeg"
          imgAlt="Saptam Bhava image 3"
          imgStyle={{ height: 320, objectFit: "contain" }}
          leftColWidth={360}
        >
          <h2>Timing & Marriage</h2>
          <p>
            Marriage timing is best judged through combined factors: dasha/antar-dasha,
            Navamsha links, Venus factors, and nodal transit triggers.
          </p>
          <p>
            Reliable windows appear when timing layers converge. Final outcomes still depend
            on maturity, practical decisions, and free will.
          </p>
          <h2>Lord Rama Example</h2>
          <p>
            Classical examples such as Lord Rama's chart are often used to study strong 7th-house
            dharmic partnership indicators in public life.
          </p>
          <h2>Essence</h2>
          <p>
            The 7th house shows how you meet the world in pairs: marriage, contracts,
            alliances, and public one-to-one relationships.
          </p>
        </HomeRow>
      </div>
    </main>
  );
}