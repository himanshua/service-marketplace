"use client";

import "../globals.css";
import "../profile/profile.css";
import UniversalShareBar from "../components/UniversalShareBar";
import { HomeRow } from "../components/HomeRow";
import React, { useState } from "react";
import { shareItems } from "../share/data";

export default function Page16Client() {
  const shareChoices = ["16-house7-a", "16-house7-b", "16-house7-c"];
  const shareBaseUrl = "https://astro.aheadterra.com/16-7th-house-marriage-vedic-astrology";
  const sharePageBase = "https://aheadterra.com/share";
  const wikiImages = {
    planets: {
      mars: "/images/wiki/mars_-_august_30_2021_-_flickr_-_kevin_m._gill.jpg",
      jupiter: "/images/wiki/jupiter_opal_2024.jpg",
      venus: "/images/wiki/venus_2_approach_image.jpg",
      mercury: "/images/wiki/mercury_in_true_color.jpg",
      saturn: "/images/wiki/saturn_during_equinox.jpg",
      sun: "/images/wiki/the_sun_in_white_light.jpg",
      rahuNode: "/images/wiki/lunar_eclipse_diagram-en.svg",
    },
    people: {
      trump: "/images/wiki/donald_trump_official_portrait_2025.jpg",
      melaniaTrump: "/images/wiki/melania_trump_2026.jpg",
      ivanaTrump: "/images/wiki/ivana_trump_cropped_retouched.jpg",
      marlaMaples: "/images/wiki/marla_maples_2014.jpg",
      margaret: "/images/wiki/margaret_thatcher_stock_portrait_-cropped-.jpg",
      denis: "/images/wiki/denis_thatcher_-cropped-.jpg",
      nehru: "/images/wiki/portrait_of_jawaharlal_nehru.jpg",
      kamala: "/images/wiki/kamala_nehru_4cr.jpg",
      obama: "/images/wiki/president_barack_obama.jpg",
      michelle: "/images/wiki/michelle_obama_2013_official_portrait.jpg",
      elizabeth: "/images/wiki/queen_elizabeth_ii_official_portrait_for_1959_tour_-retouched-_-cropped-_-3-to-4_aspect_ratio-.jpg",
      philip: "/images/wiki/duke_of_edinburgh_33_allan_warren.jpg",
      jfk: "/images/wiki/john_f._kennedy-_white_house_color_photo_portrait.jpg",
      jackie: "/images/wiki/jackie_kennedy_color_portrait_-3x4_cropped-.jpg",
      reagan: "/images/wiki/official_portrait_of_president_reagan_1981.jpg",
      nancy: "/images/wiki/nancy_reagan.jpg",
      bill: "/images/wiki/bill_clinton_-cropped_4-.jpg",
      hillary: "/images/wiki/hillary_clinton_by_gage_skidmore_4_-cropped-.jpg",
    },
    couples: {
      trumpMelania: "/images/wiki/donald_melania_trump_2018.jpg",
      trumpIvanaYoung: "/images/wiki/reagan_donald_ivana_trump.jpg",
      margaretDenis: "/images/wiki/denis_and_margaret_thatcher.jpg",
      nehruKamala: "/images/wiki/kamala_and_jawaharlal_nehru_1916.jpg",
      obamaMichelle: "/images/wiki/barack_michelle.jpg",
      elizabethPhilip: "/images/wiki/princess_elizabeth_and_duke_of_edinburgh_wedding_portrait.jpg",
      jfkJackie: "/images/wiki/john_and_jacqueline_kennedy_27_march_1963.jpg",
      reaganNancy: "/images/wiki/ronald_and_nancy_reagan_nasa_1982.jpg",
      billHillary: "/images/wiki/hillary_and_bill_clinton_in_2006.jpg",
    },
    thematic: {
      fighterJet: "/images/wiki/fighter_jet.jpg",
      aircraftCarrier: "/images/wiki/aircraft_carrier.jpg",
      submarine: "/images/wiki/submarine.jpg",
      mushroomCloud: "/images/wiki/mushroom_cloud.jpg",
      whiteHouse: "/images/wiki/white_house.jpg",
      hinduTemple: "/images/wiki/hindu_temple.jpg",
      churchCathedral: "/images/wiki/church_cathedral.jpg",
      mosque: "/images/wiki/mosque.jpg",
      weddingCouple: "/images/wiki/wedding_couple.jpg",
      romanticCouple: "/images/wiki/romantic_couple.jpg",
    },
  };
  const shareImages = {
    "16-house7-a": {
      label: "7th House – Saptam Bhava (Image 1)",
      image: "/images/saptam.jpg",
      description: "Partnerships, marriage, contracts, open enemies, public relationships.",
      slug: "saptam-bhava",
      url: sharePageBase + "/saptam-bhava",
    },
    "16-house7-b": {
      label: "7th House – Saptam Bhava (Image 2)",
      image: "/images/saptam1.jpeg",
      description: "Alternate illustration for Saptam Bhava — spouse, partners, public relations.",
      slug: "saptam-bhava-2",
      url: sharePageBase + "/saptam-bhava-2",
    },
    "16-house7-c": {
      label: "7th House Timing Framework (Image 3)",
      image: "/images/saptam3.jpeg",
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
          id="house7-section-1"
          imgSrc="/images/saptam3.jpeg"
          imgAlt="Saptam Bhava - partnership and marriage"
          leftColWidth={320}
          imgStyle={{ height: 300, maxHeight: 300, objectFit: "contain" }}
        >
          <UniversalShareBar
            shareChoices={shareChoices}
            shareImages={shareImages}
            shareBaseUrl={shareBaseUrl}
          />

          <h1>7th House Marriage Timing (Vedic Astrology): Saptam Bhava, Partnerships, and Contracts</h1>
          <p style={{ color: "#4a6071", lineHeight: 1.7 }}>
            <strong>Seventh House / सप्तम भाव</strong>
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li>Contracts and justice in partnerships.</li>
            <li><strong>शुक्रगृह / śukra-gṛha / Shukra-griha</strong> — the house of Venus (Shukra / शुक्र).</li>
            <li>Attraction, love, beauty, equity, and balance.</li>
            <li>Spouse, marriage, business partners, clients, and public dealings.</li>
          </ul>
          <p>
            <strong>Intimate themes:</strong> vulnerable exchange, sacred union, authentic presence, and shared trust.
          </p>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            The Seventh House (सप्तम भाव) is the house of partnership and marriage (विवाह और साझेदारी).
            It governs spouse-bond, legal alliances, contracts, and one-to-one public relationships.
          </p>
        </HomeRow>

        <HomeRow
          id="house7-section-2"
          imgSrc="/images/saptam.jpg"
          imgAlt="AheadTerra Saptam Bhava visual"
          leftColWidth={320}
          imgStyle={{ height: 300, maxHeight: 300, objectFit: "contain" }}
        >
          <h2>Keywords & Concepts</h2>
          <ul style={{ marginLeft: 20, color: "#1f2a44" }}>
            <li>Marriage / Spouse – विवाह / जीवनसाथी</li>
            <li>Partnerships / Contracts – साझेदारी / अनुबंध</li>
            <li>Open Enemies – प्रत्यक्ष शत्रु / स्पष्ट विरोधी</li>
            <li>Business Partners & Clients – व्यावसायिक साथी और ग्राहक</li>
            <li>Public Image in Relationships – सार्वजनिक संबंधों में छवि</li>
            <li>One-to-One Interactions – एक से एक बातचीत</li>
            <li>Balance & Harmony – संतुलन और सामंजस्य</li>
            <li>Justice & Fairness – न्याय और निष्पक्षता</li>
            <li>Venus (Shukra) Influence – शुक्र ग्रह का प्रभाव</li>
            <li>Client-facing earnings and one-to-one settlement themes.</li>
          </ul>

          <h2>Practical Notes</h2>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            Benefic planets in the 7th often support harmonious partnerships and successful unions.
            Malefics can create conflict, but can also bring decisive action and boundaries.
          </p>

          <h2>Lord Rama’s Seventh House Example</h2>
          <p>
            In Lord Rama’s chart, the 7th House placement is strong, with exalted Mars forming
            <a href="https://barbarapijan.com/bpa/Yoga/Panchmahapurusha_yoga.htm" target="_blank" rel="noopener noreferrer"> Ruchaka Yoga</a>,
            reflecting powerful public partnerships and marriage potential.
          </p>
          <p>
            The 7th lord and aspects from malefic/benefic planets color marriage outcomes, public disputes,
            contractual success, spouse qualities, and business partnership dynamics.
          </p>
        </HomeRow>

        <HomeRow
          id="house7-section-3"
          imgSrc="/images/saptam1.jpeg"
          imgAlt="Classical Saptam Bhava partnership and marriage visual"
          leftColWidth={320}
          imgStyle={{ height: 300, maxHeight: 300, objectFit: "contain" }}
        >
          <h2>Seventh House + Marriage, Contracts & Public Relations</h2>
          <p>
            The Seventh House is the house of one-to-one life. It covers marriage,
            committed partnership, public agreements, and legal contracts.
            It also shows how you handle cooperation, conflict, and shared responsibility.
            When planets influence this house, they shape the tone of your bond:
            peaceful, intense, delayed, practical, or deeply karmic.
          </p>

          <h3>Timing & Marriage</h3>
          <p>
            Marriage timing should be judged through convergence, not a single shortcut.
            In practical work, the strongest results come when dasha and transit both point
            to the same period. If only one factor is active, results are often weak,
            delayed, or temporary.
          </p>
          <h3>Top 2 Strongest Timing Triggers (Practice-Based)</h3>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li>
              <strong>Dasha trigger:</strong> sub-periods (antar-dasha) of Venus and Rahu,
              with special focus on activation of the 7th Navamsha lord and 1st Navamsha lord.
              This often opens the internal readiness phase for commitment, proposal,
              engagement, or formal union.
            </li>
            <li>
              <strong>Transit trigger:</strong> transiting Rahu-Ketu over key points such as natal Lagna,
              natal Chandra, natal nodes, natal Venus, Navamsha Lagna, Navamsha Chandra,
              or Navamsha nodes. These windows frequently mark visible relationship events,
              including social recognition of the couple.
            </li>
          </ul>

          <h3>Three-Rule Marriage Timing Filter (Expert Use)</h3>
          <p>
            I apply a practical three-step filter before confirming marriage timing.
            Step 1: a marriage-supporting bhukti must run. Step 2: nodal transit should touch
            key natal or Navamsha points. Step 3: the same trigger planet should have enough
            strength to deliver commitment, not just attraction.
          </p>
          <p>
            This prevents overprediction. Many charts show desire, but only a smaller number
            show legal/social consolidation into marriage.
          </p>

          <h3>Bhukti Signatures in Real Cases</h3>
          <p>
            <strong>Marriage timing schedule implicit in bhuktis:</strong>
            each bhukti can carry a different marriage psychology and social outcome.
            The event may be marriage in all cases, but the motive, atmosphere,
            and durability pattern can be very different.
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li>
              <strong>Shani bhukti:</strong> can become a marriage-maker during survival pressure,
              duty pressure, widow/er responsibility, child-care obligation, or social constraint.
              Even when Shani is not L-1 or L-7 in Navamsha, severe life pressure
              can force a practical marriage decision. Such unions are usually
              duty-oriented, protective, and materially realistic.
            </li>
            <li>
              <strong>Shukra bhukti:</strong> often brings romance, attraction, beauty, comfort,
              and companionship themes. The relationship may emphasize pleasure, lifestyle,
              and emotional sweetness depending on Venus strength in nativity.
              A strong Venus can promise comfort, luxury, and sensual companionship,
              but may show lower tolerance for austerity or hardship.
            </li>
            <li>
              <strong>Rahu bhukti:</strong> can produce fast, intense, boundary-crossing marriage patterns,
              often involving cultural/religious/class difference, taboo themes,
              psychological intensity, possessiveness, or urgent commitment behavior.
              These are often "hot-house" unions: very strong pull, fast movement,
              and a deep desire to cross social or psychological boundaries.
            </li>
            <li>
              <strong>1st/7th Navamsha-lord bhukti:</strong> often creates strong mirroring attraction.
              Each partner carries traits the other needs to activate, producing deep
              psychological pull and role-complement in public/private life.
              This can look like a compensation bond where inner/outer roles naturally split.
            </li>
            <li>
              <strong>Important Venus-dasha note:</strong> any supportive bhukti running inside
              Venus maha-dasha can also deliver marriage, especially when transit and
              Navamsha confirmations are active in the same window.
            </li>
          </ul>

          <h3>One Major Mistake This Page Corrects</h3>
          <p>
            Many people judge marriage timing only from the 7th lord from Lagna.
            That is not wrong, but it is incomplete. Jyotisha requires a combined method:
            dasha sequence, transit confirmation, Venus factors, Navamsha lords,
            and nodal triggers. One-planet prediction gives partial truth,
            but not reliable timing.
          </p>

          <h3>Additional Key Factors</h3>
          <p>
            I also include the 7th from Chandra and Dara Karaka (DK), because they are
            highly relevant in mate-selection, engagement phases, and emotional readiness.
            Nodal activations often mark social or physical recognition of the couple,
            or a sudden shift in relationship status.
          </p>
          <p>
            For long-term outcomes, emotional coherence matters more than physical attraction.
            In this view, DK and Navamsha lords are central for durability.
            Rahu is treated as a lunar node (not one of the 7 classical graha),
            while Venus can produce deep attraction and strong bonding potential.
            Attraction can start a relationship, but emotional quality decides whether
            it survives time.
          </p>
          <p>
            Read timing as probability windows, then confirm through lived maturity,
            practical decisions, family context, and actual relationship behavior.
            Timing shows opportunity. Stability is created by character and action.
          </p>

          <h3>Career & Partnership Significance</h3>
          <p>
            The 7th house is important for business partners, client relationships, and contracts.
            Strong 7th placements help form lasting alliances and public cooperation.
          </p>

          <h2>In simple words — 7th House (सप्तम भाव)</h2>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            Positive effects: harmonious relationships, successful partnerships, and cooperation.
            Negative effects: conflicts, open rivals, litigation, and imbalance in one-to-one dealings.
          </p>

          <h2>Essence</h2>
          <p>
            The 7th house shows how you meet the world in pairs — marriage, contracts,
            and the public partner.
          </p>
        </HomeRow>

        <HomeRow
          id="house7-section-4"
          imgSrc="/images/Rama.JPG"
          imgAlt="Lord Rama chart example for seventh house"
          leftColWidth={320}
          imgStyle={{ height: 300, maxHeight: 300, objectFit: "contain" }}
        >
          <h2>Lord Rama Chart: Deeper Study Row</h2>
          <p>
            This row is reserved for classical reference reading. In the Rama framework,
            relationship dharma is studied through strength of the 7th house, dignity of the 7th lord,
            and benefic support from Guru-like influences.
          </p>
          <p>
            The purpose of this example is not imitation, but calibration: how to separate
            attraction from commitment, and commitment from duty.
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li>Check 7th house condition in D-1 and D-9.</li>
            <li>Check 7th lord strength, combustion, retrograde, and aspect patterns.</li>
            <li>Check Venus and DK for relationship maturity and holding capacity.</li>
            <li>Confirm timing through dasha activation plus transit triggers.</li>
          </ul>
        </HomeRow>

        <HomeRow
          id="house7-section-5"
          imgSrc="/images/saptam_attraction.svg"
          imgAlt="7th house applied checklist"
          leftColWidth={320}
          imgStyle={{ height: 300, maxHeight: 300, objectFit: "contain" }}
        >
          <h2>Applied Relationship Checklist</h2>
          <p>
            Use this row as a practical decision layer before finalizing marriage or partnership agreements.
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li>Emotional consistency: stable response under stress.</li>
            <li>Value alignment: money, family, duty, and long-term goals.</li>
            <li>Conflict style: whether disagreements become dialogue or damage.</li>
            <li>Social compatibility: ability to stand together publicly.</li>
            <li>Timing fit: whether current dasha/transit supports stability.</li>
          </ul>
          </HomeRow>

          <HomeRow
            id="case-margaret-thatcher"
            imgSrc={wikiImages.couples.margaretDenis}
            imgAlt="Margaret Thatcher and Denis Thatcher together"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.people.margaret} alt="Margaret Thatcher" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.people.denis} alt="Denis Thatcher" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={380}
            imgStyle={{ height: 460, maxHeight: 460, objectFit: "contain" }}
          >
            <h2>Case Study: Margaret Thatcher’s Marriage Timing</h2>
            <p>
              <strong>Margaret Thatcher</strong> (UK’s first female Prime Minister, “Iron Lady,” longest-serving 20th-century leader, architect of free-market reforms, won the 1982 Falklands War) is a classic example. She married Denis Thatcher on <strong>13 December 1951</strong>.
            </p>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              Read the full breakdown here:{" "}
              <a
                href="/case-study/margaret-thatcher-marriage-timing-vedic-astrology"
                target="_self"
                rel="noopener noreferrer"
              >
                Margaret Thatcher Marriage Timing Case Study
              </a>
              .
            </p>
            <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
              <li>
                <strong>Dasha Sequence:</strong> Marriage occurred during her <strong>Venus-Venus</strong> period, a classic marriage-supporting dasha for women, especially when Venus is strong or well-placed.
              </li>
              <li>
                <strong>Transit Triggers:</strong> At the time of marriage, key transits activated her 7th house and Venus, supporting partnership and public union.
              </li>
              <li>
                <strong>Navamsa (D9):</strong> Her Navamsa chart shows strong Venus and supportive 7th house factors, confirming the marriage window.
              </li>
              <li>
                <strong>Teaching Point:</strong> This case demonstrates the convergence of dasha, transit, and divisional chart logic for reliable marriage timing.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="yoga-guru-mangal"
            imgSrc="/images/wiki/conjunction_-mars-_the_moon-_saturn_and_jupiter-_-_may_13-_2020_-_03-38_am.jpg"
            imgAlt="Guru Mangal Yoga - Mars and Jupiter in 7th from Moon"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.planets.mars} alt="Mars" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.planets.jupiter} alt="Jupiter" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={320}
            imgStyle={{ height: 340, maxHeight: 340, objectFit: "contain" }}
          >
            <h2>Guru Mangal Yoga: Mars & Jupiter in 7th from Moon</h2>
            <p style={{ color: '#274153', lineHeight: 1.6 }}>
              <strong>Guru Mangal Yoga</strong> is a classic Vedic combination formed when <strong>Mars</strong> and <strong>Jupiter</strong> are together in the 7th house from the Moon. This yoga is known for energizing marriage partnerships with ambition, learning, and mutual respect. It often brings a dynamic, growth-oriented relationship, blending Mars’ drive with Jupiter’s wisdom. In expert practice, this yoga is considered highly favorable for those seeking a supportive, energetic, and inspiring life partner.
            </p>
            <h3>Simple Remedies (Supportive, Not Superstitious)</h3>
            <p style={{ color: '#274153', lineHeight: 1.6 }}>
              Strengthen relationship outcomes through disciplined communication, clear agreements, consistent routines, and respectful boundaries. Spiritual remedies are supportive when paired with responsible action.
            </p>
          </HomeRow>

          <HomeRow
            id="yoga-venus-mercury-7th-moon"
            imgSrc="/images/wiki/venus_and_mercury_2020-05-26-_200735.jpg"
            imgAlt="Venus and Mercury in 7th from Moon"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.planets.venus} alt="Venus" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.planets.mercury} alt="Mercury" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={320}
            imgStyle={{ height: 340, maxHeight: 340, objectFit: "contain" }}
          >
            <h2>Classic Yoga: Venus + Mercury in the 7th from Moon</h2>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                When both <strong>Venus</strong> and <strong>Mercury</strong> are placed together in the 7th house from the Moon, it forms a yoga for harmonious, communicative, and affectionate partnerships.
              </li>
              <li>
                This combination often brings a spouse who is charming, witty, and supportive of intellectual and artistic pursuits.
              </li>
              <li>
                Marriage tends to be based on mutual understanding, playful dialogue, and shared creative interests.
              </li>
              <li>
                This yoga is especially favorable for those seeking a partner who values both love and learning.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="yoga-jupiter-venus-7th-moon"
            imgSrc="/images/wiki/jupiter_-_venus_conjunction.jpg"
            imgAlt="Jupiter and Venus in 7th from Moon"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.planets.jupiter} alt="Jupiter" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.planets.venus} alt="Venus" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={320}
            imgStyle={{ height: 340, maxHeight: 340, objectFit: "contain" }}
          >
            <h2>Classic Yoga: Jupiter + Venus in the 7th from Moon</h2>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                When <strong>Jupiter</strong> and <strong>Venus</strong> are together in the 7th house from the Moon, it creates a highly auspicious yoga for marriage.
              </li>
              <li>
                This yoga indicates a wise, loving, and prosperous partner, and a relationship based on mutual growth and happiness.
              </li>
              <li>
                The marriage is often marked by generosity, shared values, and a strong sense of purpose.
              </li>
              <li>
                This is one of the most favorable yogas for long-term harmony and abundance in partnership.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="yoga-rahu-venus-7th-moon"
            imgSrc="/images/wiki/navagraha_pooja.jpg"
            imgAlt="Rahu and Venus in 7th from Moon"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.planets.rahuNode} alt="Rahu node" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.planets.venus} alt="Venus" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={320}
            imgStyle={{ height: 340, maxHeight: 340, objectFit: "contain" }}
          >
            <h2>Classic Yoga: Rahu + Venus in the 7th from Moon</h2>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                When <strong>Rahu</strong> and <strong>Venus</strong> are together in the 7th house from the Moon, it can bring unconventional, cross-cultural, or fated relationships.
              </li>
              <li>
                This yoga often produces strong attraction, transformative experiences, and a desire to cross social or psychological boundaries in partnership.
              </li>
              <li>
                Marriage may involve sudden or unexpected events, or a partner from a very different background.
              </li>
              <li>
                This yoga is especially relevant for those seeking a relationship that challenges norms and brings deep personal growth.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="case-queen-elizabeth-ii"
            imgSrc={wikiImages.couples.elizabethPhilip}
            imgAlt="Queen Elizabeth II and Prince Philip together"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.people.elizabeth} alt="Queen Elizabeth II" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.people.philip} alt="Prince Philip" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={380}
            imgStyle={{ height: 460, maxHeight: 460, objectFit: "contain" }}
          >
            <h2>Case Study: Queen Elizabeth II’s Marriage Timing</h2>
            <p>
              <strong>Queen Elizabeth II</strong> (UK’s longest-reigning monarch, married Prince Philip in 1947) is a classic example of 7th from Moon activation. She married during her <strong>Venus dasha</strong>, with strong 7th house factors from the Moon and Navamsa chart.
            </p>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              Full case page:{" "}
              <a href="/case-study/queen-elizabeth-ii-marriage-timing-vedic-astrology" target="_self" rel="noopener noreferrer">
                Queen Elizabeth II Marriage Timing Case Study
              </a>
              .
            </p>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                <strong>Dasha Sequence:</strong> Marriage occurred during her <strong>Venus</strong> period, a classic marriage-supporting dasha, with Venus influencing the 7th from Moon.
              </li>
              <li>
                <strong>Transit Triggers:</strong> Key transits activated her 7th house from Moon, supporting partnership and public union.
              </li>
              <li>
                <strong>Navamsa (D9):</strong> Her Navamsa chart shows strong Venus and supportive 7th house factors, confirming the marriage window.
              </li>
              <li>
                <strong>Teaching Point:</strong> This case demonstrates the importance of the 7th from Moon in reliable marriage timing.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="case-jawaharlal-nehru"
            imgSrc={wikiImages.couples.nehruKamala}
            imgAlt="Jawaharlal Nehru and Kamala Nehru together"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.people.nehru} alt="Jawaharlal Nehru" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.people.kamala} alt="Kamala Nehru" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={380}
            imgStyle={{ height: 460, maxHeight: 460, objectFit: "contain" }}
          >
            <h2>Case Study: Jawaharlal Nehru’s Marriage Timing</h2>
            <p>
              <strong>Jawaharlal Nehru</strong> (India’s first Prime Minister, married Kamala Nehru in 1916) is a strong example of 7th from Moon activation. He married during a <strong>Venus/Rahu dasha</strong>, with clear 7th house triggers from the Moon.
            </p>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              Full case page:{" "}
              <a href="/case-study/jawaharlal-nehru-marriage-timing-vedic-astrology" target="_self" rel="noopener noreferrer">
                Jawaharlal Nehru Marriage Timing Case Study
              </a>
              .
            </p>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                <strong>Dasha Sequence:</strong> Marriage occurred during a <strong>Venus/Rahu</strong> period, with Venus and Rahu influencing the 7th from Moon.
              </li>
              <li>
                <strong>Transit Triggers:</strong> Key transits activated his 7th house from Moon, supporting partnership and marriage.
              </li>
              <li>
                <strong>Navamsa (D9):</strong> His Navamsa chart shows supportive 7th house factors, confirming the marriage window.
              </li>
              <li>
                <strong>Teaching Point:</strong> This case highlights the role of the 7th from Moon and nodal triggers in marriage timing.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="case-jfk"
            imgSrc={wikiImages.couples.jfkJackie}
            imgAlt="John F. Kennedy and Jacqueline Kennedy together"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.people.jfk} alt="John F. Kennedy" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.people.jackie} alt="Jacqueline Kennedy" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={380}
            imgStyle={{ height: 460, maxHeight: 460, objectFit: "contain" }}
          >
            <h2>Case Study: John F. Kennedy’s Marriage Timing</h2>
            <p>
              <strong>John F. Kennedy</strong> (35th President of the USA, married Jacqueline Kennedy in 1953) is a notable example of 7th from Moon activation. He married during his <strong>Venus dasha</strong>, with strong 7th house factors from the Moon and Navamsa chart.
            </p>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              Full case page:{" "}
              <a href="/case-study/john-f-kennedy-marriage-timing-vedic-astrology" target="_self" rel="noopener noreferrer">
                John F. Kennedy Marriage Timing Case Study
              </a>
              .
            </p>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                <strong>Dasha Sequence:</strong> Marriage occurred during his <strong>Venus</strong> period, with Venus influencing the 7th from Moon.
              </li>
              <li>
                <strong>Transit Triggers:</strong> Key transits activated his 7th house from Moon, supporting partnership and public union.
              </li>
              <li>
                <strong>Navamsa (D9):</strong> His Navamsa chart shows strong Venus and supportive 7th house factors, confirming the marriage window.
              </li>
              <li>
                <strong>Teaching Point:</strong> This case demonstrates the convergence of dasha, transit, and 7th from Moon logic for reliable marriage timing.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="yoga-saturn-venus-7th-moon"
            imgSrc="/images/wiki/mercury_venus_saturn_lineup_formation.jpg"
            imgAlt="Saturn and Venus in 7th from Moon"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.planets.saturn} alt="Saturn" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.planets.venus} alt="Venus" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={320}
            imgStyle={{ height: 340, maxHeight: 340, objectFit: "contain" }}
          >
            <h2>Classic Yoga: Saturn + Venus in the 7th from Moon</h2>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                When <strong>Saturn</strong> and <strong>Venus</strong> are together in the 7th house from the Moon, it gives a practical and duty-oriented marriage pattern.
              </li>
              <li>
                This yoga often shows delayed but serious commitment, with focus on stability, responsibility, and long-term structure.
              </li>
              <li>
                Emotional expression may be measured, but partnership endurance is usually strong when values align.
              </li>
              <li>
                It is favorable for people seeking a reliable, mature, and disciplined life partner.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="yoga-sun-venus-7th-moon"
            imgSrc="/images/wiki/2012_transit_of_venus_from_sf.jpg"
            imgAlt="Sun and Venus in 7th from Moon"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.planets.sun} alt="Sun" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.planets.venus} alt="Venus" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={320}
            imgStyle={{ height: 340, maxHeight: 340, objectFit: "contain" }}
          >
            <h2>Classic Yoga: Sun + Venus in the 7th from Moon</h2>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                When <strong>Sun</strong> and <strong>Venus</strong> join in the 7th from Moon, marriage themes become visible, status-linked, and socially recognized.
              </li>
              <li>
                This yoga can bring a partner with leadership traits, public visibility, or strong self-identity.
              </li>
              <li>
                The relationship often requires balance between personal ego and shared harmony.
              </li>
              <li>
                With supportive dasha and transit, this combination can give a dignified and influential union.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="yoga-mercury-jupiter-7th-moon"
            imgSrc="/images/wiki/venus-_mercury_and_jupiter_-28479103954-.jpg"
            imgAlt="Mercury and Jupiter in 7th from Moon"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.planets.mercury} alt="Mercury" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.planets.jupiter} alt="Jupiter" style={{ width: "calc(50% - 4px)", height: 140, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={320}
            imgStyle={{ height: 340, maxHeight: 340, objectFit: "contain" }}
          >
            <h2>Classic Yoga: Mercury + Jupiter in the 7th from Moon</h2>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                When <strong>Mercury</strong> and <strong>Jupiter</strong> are placed together in the 7th from Moon, it supports intelligent, ethical, and growth-driven partnership.
              </li>
              <li>
                This yoga often gives a spouse who is thoughtful, educated, and cooperative in decision-making.
              </li>
              <li>
                Marriage outcomes improve through dialogue, learning, and respect for shared principles.
              </li>
              <li>
                It is especially supportive for unions built on communication, mentorship, and long-term wisdom.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="case-barack-obama"
            imgSrc={wikiImages.couples.obamaMichelle}
            imgAlt="Barack Obama and Michelle Obama together"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.people.obama} alt="Barack Obama" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.people.michelle} alt="Michelle Obama" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={380}
            imgStyle={{ height: 460, maxHeight: 460, objectFit: "contain" }}
          >
            <h2>Case Study: Barack Obama’s Marriage Timing</h2>
            <p>
              <strong>Barack Obama</strong> (44th President of the USA, married Michelle Obama in 1992) is used here as a modern teaching example for 7th from Moon marriage timing logic.
            </p>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              Full case page:{" "}
              <a href="/case-study/barack-obama-marriage-timing-vedic-astrology" target="_self" rel="noopener noreferrer">
                Barack Obama Marriage Timing Case Study
              </a>
              .
            </p>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                <strong>Timing Model:</strong> marriage windows are judged through 7th-from-Moon activation plus supportive Venus-linked periods.
              </li>
              <li>
                <strong>Transit Layer:</strong> nodal and benefic transit contact to Moon-related partnership points is treated as a practical event trigger.
              </li>
              <li>
                <strong>Divisional Check:</strong> D9 confirmation is used before final timing judgment.
              </li>
              <li>
                <strong>Teaching Point:</strong> modern public marriages are best read using a convergence method, not a single factor.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="case-ronald-reagan"
            imgSrc={wikiImages.couples.reaganNancy}
            imgAlt="Ronald Reagan and Nancy Reagan together"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.people.reagan} alt="Ronald Reagan" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.people.nancy} alt="Nancy Reagan" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={380}
            imgStyle={{ height: 460, maxHeight: 460, objectFit: "contain" }}
          >
            <h2>Case Study: Ronald Reagan’s Marriage Timing</h2>
            <p>
              <strong>Ronald Reagan</strong> (40th President of the USA, married Nancy Reagan in 1952) is a useful case for studying 7th-from-Moon triggers in a second-marriage context.
            </p>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              Full case page:{" "}
              <a href="/case-study/ronald-reagan-marriage-timing-vedic-astrology" target="_self" rel="noopener noreferrer">
                Ronald Reagan Marriage Timing Case Study
              </a>
              .
            </p>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                <strong>Dasha Logic:</strong> Venus and partnership-linked sub-periods are prioritized in second-marriage timing.
              </li>
              <li>
                <strong>Transit Support:</strong> strong public-union events often coincide with nodal or Jupiter contact to Moon-based partnership points.
              </li>
              <li>
                <strong>Navamsa (D9):</strong> D9 support helps separate temporary relationship momentum from stable marriage outcomes.
              </li>
              <li>
                <strong>Teaching Point:</strong> second marriages require stricter convergence checks for reliability.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="case-bill-clinton"
            imgSrc={wikiImages.couples.billHillary}
            imgAlt="Bill Clinton and Hillary Clinton together"
            leftContent={(
              <div style={{ width: "100%", display: "flex", gap: 8 }}>
                <img src={wikiImages.people.bill} alt="Bill Clinton" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
                <img src={wikiImages.people.hillary} alt="Hillary Clinton" style={{ width: "calc(50% - 4px)", height: 180, objectFit: "contain", background: "#fff", borderRadius: 10 }} />
              </div>
            )}
            leftColWidth={380}
            imgStyle={{ height: 460, maxHeight: 460, objectFit: "contain" }}
          >
            <h2>Case Study: Bill Clinton’s Marriage Timing</h2>
            <p>
              <strong>Bill Clinton</strong> (42nd President of the USA, married Hillary Rodham in 1975) is another public case for 7th-from-Moon marriage timing analysis.
            </p>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              Full case page:{" "}
              <a href="/case-study/bill-clinton-marriage-timing-vedic-astrology" target="_self" rel="noopener noreferrer">
                Bill Clinton Marriage Timing Case Study
              </a>
              .
            </p>
            <ul style={{ marginLeft: 20, color: '#1f2a44', lineHeight: 1.6 }}>
              <li>
                <strong>Dasha Lens:</strong> Venus-linked or 7th-significator periods are treated as core windows for commitment.
              </li>
              <li>
                <strong>Transit Lens:</strong> marriage manifestation is strengthened when transit confirms Moon-based partnership houses.
              </li>
              <li>
                <strong>Divisional Lens:</strong> D9 validation is used to confirm durability and social formalization of union.
              </li>
              <li>
                <strong>Teaching Point:</strong> timing accuracy improves when dasha, transit, and Moon-based partnership logic agree.
              </li>
            </ul>
          </HomeRow>

          <HomeRow
            id="house7-architecture-power-visuals"
            imgSrc={wikiImages.thematic.churchCathedral}
            imgAlt="Grand wedding venue architecture symbolizing sacred union"
            leftColWidth={380}
            imgStyle={{ height: 460, maxHeight: 460, objectFit: "cover" }}
          >
            <h2>Church, Marriage, and the 7th House</h2>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              The 7th house represents formal union, vows, and publicly witnessed commitment.
              A church setting symbolizes sacred partnership, social acknowledgment, and the step from private love to recognized marriage.
            </p>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              In Saptam Bhava terms, marriage is not only emotional bonding; it is also ritual, responsibility,
              and a covenant carried in front of family, community, and dharmic values.
            </p>
            <p style={{ color: "#5f6f82", lineHeight: 1.4, fontSize: 12 }}>
              <strong>Media Credits:</strong>{" "}
              <a href="https://commons.wikimedia.org/wiki/File:Salisbury_Cathedral_Nave,_Wiltshire,_UK_-_Diliff.jpg" target="_blank" rel="noopener noreferrer">Cathedral (CC BY-SA 3.0)</a>
            </p>
          </HomeRow>

          <HomeRow
            id="case-donald-trump"
            imgSrc={wikiImages.couples.trumpMelania}
            imgAlt="Donald Trump and Melania Trump together"
            leftContent={(
              <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                {[
                  { src: wikiImages.people.trump, alt: "Donald Trump", caption: "Donald Trump (individual portrait)" },
                  { src: wikiImages.people.ivanaTrump, alt: "Ivana Trump", caption: "Ivana Trump" },
                  { src: wikiImages.people.marlaMaples, alt: "Marla Maples", caption: "Marla Maples" },
                  { src: wikiImages.people.melaniaTrump, alt: "Melania Trump", caption: "Melania Trump" },
                  { src: wikiImages.couples.trumpIvanaYoung, alt: "Donald and Ivana Trump (younger-era public photo)", caption: "Donald & Ivana (younger-era)" },
                  { src: "/images/nonwiki/donald_melania_flickr_by.jpg", alt: "Donald and Melania (non-wiki licensed photo)", caption: "Donald & Melania (Flickr)" },
                  { src: "/images/nonwiki/trump_melania_whitehouse_pdm.jpg", alt: "Donald and Melania White House photo", caption: "Donald & Melania (White House)" },
                ].map((item) => (
                  <div key={item.src} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <img
                      src={item.src}
                      alt={item.alt}
                      style={{ width: "100%", height: 190, objectFit: "cover", background: "#fff", borderRadius: 10, cursor: "zoom-in" }}
                    />
                    <p style={{ margin: 0, fontSize: 12, color: "#4a6071", lineHeight: 1.3 }}>{item.caption}</p>
                  </div>
                ))}
              </div>
            )}
            leftColWidth={400}
            imgStyle={{ height: 520, maxHeight: 520, objectFit: "cover" }}
          >
            <h2>Case Study: Donald Trump’s Marriage Timeline Through 7th-House Lens</h2>
            <p>
              <strong>Donald Trump</strong> is a modern public example for studying multiple marriage
              phases through Saptam Bhava. His three marriages (Ivana, Marla, Melania) are useful
              for observing how partnership timing can manifest in distinct life periods.
            </p>
            <p style={{ color: "#274153", lineHeight: 1.6, marginBottom: 6 }}>
              <strong>Marriage dates and dasha-bhukti interpretation (Month Day, Year):</strong>
            </p>
            <ol style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
              <li>
                <strong>Ivana Trump — April 7, 1977:</strong> In this analysis model, the marriage is read during
                <strong> Jupiter bhukti</strong>. Jupiter is treated as the <strong>7th Navamsa lord</strong>, and the
                Jupiter sub-period under <strong>Sun dasha</strong> is interpreted as a direct partnership-activation window.
              </li>
              <li>
                <strong>Marla Maples — December 20, 1993:</strong> This marriage is interpreted in
                <strong> Saturn bhukti</strong> of <strong>Mars dasha</strong>. In practical Vedic timing work, Saturn can trigger
                marriage under duty, pressure, remarriage context, scarcity psychology, or social obligation. Saturn is also
                treated here as an important <strong>Dara Karaka</strong> factor.
              </li>
              <li>
                <strong>Melania Trump — January 22, 2005:</strong> This marriage is also interpreted in
                <strong> Saturn bhukti</strong>, but under <strong>Rahu dasha</strong>. The reading remains consistent:
                Saturn can formalize union through responsibility, social structure, and practical pressure, with added emphasis
                from Saturn's Dara Karaka significance in this framework.
              </li>
            </ol>
            <h3>Harsha Vipreet Rajyoga Reading in This Trump Framework</h3>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              In this interpretive model, Trump's <strong>6th lord Saturn</strong> is treated as placed in the
              <strong> 12th house</strong>, forming a <strong>Harsha Vipreet Rajyoga</strong> pattern.
              The core logic is that adversity, enemies, and litigation themes can reverse over time:
              opposition becomes intense, but opponents may damage themselves through overextension.
            </p>
            <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
              <li><strong>Classical principle:</strong> Harsha-type Vipareeta effects are read when the 6th lord is in the 6th, 8th, or 12th.</li>
              <li><strong>Applied outcome:</strong> strong enemy environment, but eventual self-cancelling opposition.</li>
              <li><strong>Health/service angle:</strong> stress cycles can rise, yet recovery and strategic adaptation also rise.</li>
              <li><strong>Material angle:</strong> struggle-linked gains may appear after pressure and conflict phases.</li>
            </ul>

            <h3>Current Timing Window: Jupiter Dasha, Venus Bhukti (Until October 2026)</h3>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              Based on your provided timing screenshot, this section reads an active <strong>Jupiter maha-dasha</strong>
              with <strong>Venus bhukti</strong> running up to approximately <strong>October 2026</strong>.
              In this framework, Venus is read in the 12th and closely associated with Saturn (the 6th lord),
              so conflict, legal friction, political confrontation, and relationship strain can intensify in the same period.
            </p>
            <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
              <li><strong>Shukra in 12th:</strong> expenditure, hidden negotiations, private pressure, and image-management costs.</li>
              <li><strong>Shukra + Shani linkage:</strong> duty-heavy partnerships, karmic strain, and structured conflict resolution.</li>
              <li><strong>Rahu/Shani-type activation logic:</strong> quarrels, authority friction, legal risk, and social polarization themes.</li>
              <li><strong>Practical reading:</strong> fight windows are high, but outcomes depend on discipline, legal strategy, and timing control.</li>
            </ul>

            <h3>Chart Evidence Snapshot (Right-Column Interpretation)</h3>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              The dasha panel you shared indicates Jupiter MD from <strong>March 19, 2016</strong> to <strong>March 20, 2032</strong>,
              with Venus AD from <strong>February 1, 2024</strong> to approximately <strong>October 5, 2026</strong>.
              This is the timing basis used for the above interpretation.
            </p>

            <h3>Modern Conflict Visual Layer (Trump Context)</h3>
            <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginBottom: 8 }}>
              <img src={wikiImages.thematic.fighterJet} alt="Modern fighter jet" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10, background: "#fff" }} />
              <img src={wikiImages.thematic.aircraftCarrier} alt="Aircraft carrier operations" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10, background: "#fff" }} />
              <img src={wikiImages.thematic.submarine} alt="Strategic submarine" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10, background: "#fff" }} />
              <img src={wikiImages.thematic.mushroomCloud} alt="High-stakes deterrence imagery" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10, background: "#fff" }} />
              <img src="/images/nonwiki/f15_afterburner_nonwiki.jpg" alt="F-15 afterburner image" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10, background: "#fff" }} />
              <img src="/images/nonwiki/aircraft_carrier_nonwiki.jpg" alt="Modern aircraft carrier image" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10, background: "#fff" }} />
            </div>
            <p style={{ color: "#274153", lineHeight: 1.6 }}>
              For readers searching <strong>Donald Trump marriage astrology</strong> and <strong>Trump-Melania relationship timing</strong>,
              this row highlights a practical 7th-house approach: relationship events appear in recurring windows,
              and each marriage phase can activate different dasha/transit signatures.
            </p>
            <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
              <li><strong>Marriage sequence:</strong> multiple formal unions across separate timing windows.</li>
              <li><strong>7th-house teaching:</strong> one chart may show repeated partnership activation, not only one event.</li>
              <li><strong>Node/Venus relevance:</strong> attraction phases and formal commitment phases can differ.</li>
              <li><strong>Teaching point:</strong> timing must be read as recurring windows with context, maturity, and social conditions.</li>
            </ul>
            <p style={{ color: "#5f6f82", lineHeight: 1.4, fontSize: 12 }}>
              <strong>Media Credits:</strong>{" "}
              <a href="https://commons.wikimedia.org/wiki/File:Donald_%26_Melania_Trump_2018-07-12_03.jpg" target="_blank" rel="noopener noreferrer">Donald & Melania (Wikimedia Commons)</a>{" | "}
              <a href="https://commons.wikimedia.org/wiki/File:Donald_Trump_official_portrait_2025.jpg" target="_blank" rel="noopener noreferrer">Donald Trump portrait (Wikimedia Commons)</a>{" | "}
              <a href="https://commons.wikimedia.org/wiki/File:Ivana_Trump_cropped_retouched.jpg" target="_blank" rel="noopener noreferrer">Ivana Trump (Wikimedia Commons)</a>{" | "}
              <a href="https://commons.wikimedia.org/wiki/File:Marla_Maples_2014.jpg" target="_blank" rel="noopener noreferrer">Marla Maples (Wikimedia Commons)</a>{" | "}
              <a href="https://commons.wikimedia.org/wiki/File:Melania_Trump_2026.jpg" target="_blank" rel="noopener noreferrer">Melania Trump (Wikimedia Commons)</a>{" | "}
              <a href="https://commons.wikimedia.org/wiki/File:Reagan_with_Donald_and_Ivana_Trump.jpg" target="_blank" rel="noopener noreferrer">Donald & Ivana (younger-era, Wikimedia Commons)</a>{" | "}
              <a href="https://www.flickr.com/photos/39027316@N00/254102797" target="_blank" rel="noopener noreferrer">Donald & Melania (Flickr, CC BY)</a>{" | "}
              <a href="https://www.flickr.com/photos/148748355@N05/45862650911" target="_blank" rel="noopener noreferrer">Trump & Melania at Ambassador's Residence (White House, Public Domain)</a>{" | "}
              <a href="https://commons.wikimedia.org/wiki/File:F-15_vertical_deploy.jpg" target="_blank" rel="noopener noreferrer">Fighter Jet (Public Domain)</a>{" | "}
              <a href="https://commons.wikimedia.org/wiki/File:An_F-A-18C_Hornet_launches_from_the_flight_deck_of_the_conventionally_powered_aircraft_carrier.jpg" target="_blank" rel="noopener noreferrer">Aircraft Carrier (Public Domain)</a>{" | "}
              <a href="https://commons.wikimedia.org/wiki/File:Submarine_M-296_2016_G2.jpg" target="_blank" rel="noopener noreferrer">Submarine (Public Domain)</a>{" | "}
              <a href="https://commons.wikimedia.org/wiki/File:Operation_Crossroads_Baker_Edit.jpg" target="_blank" rel="noopener noreferrer">Mushroom Cloud (Public Domain)</a>{" | "}
              <a href="https://www.flickr.com/photos/16638697@N00/276981732" target="_blank" rel="noopener noreferrer">F-15 Afterburner (Flickr, CC BY-SA)</a>{" | "}
              <a href="https://www.flickr.com/photos/48399297@N04/7844700644" target="_blank" rel="noopener noreferrer">Aircraft Carrier (Flickr, CC BY-SA)</a>
            </p>
          </HomeRow>
      </div>
    </main>
  );
}