"use client";

import "../globals.css";
import "../profile/profile.css";
import UniversalShareBar from "../components/UniversalShareBar";
import { HomeRow } from "../components/HomeRow";
import React, { useState } from "react";
import { shareItems } from "../share/data"; // add this near top with other imports


export default function Page15Client() {
  const defaultWhatsappBaseUrl = "https://wa.me/919336254564";
  const envWhatsappBaseUrl = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
  const whatsappBaseUrl = envWhatsappBaseUrl.includes("9336254564")
    ? envWhatsappBaseUrl
    : defaultWhatsappBaseUrl;
  const bottomCtaLink = `${whatsappBaseUrl}?text=${encodeURIComponent(
    "Hi, I want a paid Ari Bhava (6th House) consultation after reading the full page. Source: page_6th_house_bottom_cta"
  )}`;
  const shareChoices = ["15-house6-a", "15-house6-b"];
  const shareBaseUrl = "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology";
  const sharePageBase = "https://aheadterra.com/share"; // use /share/<slug> for readable links
  const shareImages = {
    "15-house6-a": {
      label: "6th House – Ari Bhava (Image 1)",
      image: "/images/ari.jpg",
      description: "Enemies, health, service, debts, daily work, litigation, and obstacles.",
      slug: "ari-bhava",
      url: sharePageBase + "/ari-bhava",
    },
    "15-house6-b": {
      label: "6th House – Ari Bhava (Image 2)",
      image: "/images/ari1.jpg",
      description: "Alternate illustration for Ari Bhava — service & health.",
      slug: "ari-bhava-2",
      url: sharePageBase + "/ari-bhava-2",
    },
  };

  const [selected, setSelected] = useState("15-house6-a"); // default to ari (image A)

  // --- INSERT: small helpers (place BEFORE return) ---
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

      // Resolve a human-readable slug:
      const slug =
        item.slug || // prefer slug on local shareImages entry
        Object.keys(shareItems).find((k) => {
          // try to match by image URL if no slug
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
      const keys = ["15-house6-a", "15-house6-b"];
      const files = await Promise.all(
        keys.map((k) => fetchFileFromUrl(shareImages[k].image, k))
      );

      const shareSlug = keys.map((k) => shareImages[k].slug || k).join("-");
      const shareUrl = `${sharePageBase}/${encodeURIComponent(shareSlug)}`;

      const shareText = `Ari Bhava illustrations\n\n${shareUrl}`;

      if (navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          title: "6th House – Ari Bhava (Images)",
          text: shareText,   // include link in text for reliability
          files,
          url: shareUrl,
        });
        return;
      }
    } catch (e) {
      console.error(e);
    }

    window.open(`${sharePageBase}/${encodeURIComponent("ari-bhava,ari-bhava-2")}`, "_blank", "noopener");
    window.open(shareImages["15-house6-a"].image, "_blank", "noopener");
    window.open(shareImages["15-house6-b"].image, "_blank", "noopener");
  }
  // --- END INSERT ---

  return (
    <main data-cms-section="hero" className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow
          id="house6-section-1"
          imgSrc="/images/ari.jpg"
          imgAlt="Ari Bhava – 6th House"
          leftColWidth={320}
          imgStyle={{ height: 300, maxHeight: 300, objectFit: "contain" }}
        >
          <UniversalShareBar
            shareChoices={shareChoices}
            shareImages={shareImages}
            shareBaseUrl={shareBaseUrl}
          />

          <h2 style={{ color: "#0d47a1", margin: 0 }}>6th House – Ari Bhava (षष्ठ भाव)</h2>
          <p style={{ margin: 0, color: "#555" }}>
            Enemies, illness, service, debts, daily work, litigation, and overcoming obstacles.
          </p>

          <h1 data-cms-field="title">Ari Bhava Meaning (6th House) in Vedic Astrology</h1>
          <p data-cms-field="subtitle" style={{ color: "#4a6071", lineHeight: 1.7 }}>
            Ari / अरि = enemy, opponent; also service, daily work, health challenges, and service-oriented duties.
          </p>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            The Sixth House governs enemies, illnesses, debts, legal matters, service, and routine work. It shows where we face opposition and where we can build strength by disciplined effort.
          </p>

          <h2>Keywords & Concepts</h2>
          <ul style={{ marginLeft: 20, color: "#1f2a44" }}>
            <li>Enemies / Opponents – शत्रु – śatru</li>
            <li>Health / Illness – स्वास्थ्य / रोग – svasthya / roga</li>
            <li>Service / Jobs – सेवा / कार्य – seva / kārya</li>
            <li>Debts & Liabilities – ऋण – ṛṇa</li>
            <li>Litigation & Legal – न्याय, मुक़दमे – nyāya</li>
            <li>Daily Routine – दिनचर्या – dinacaryā</li>
            <li>Overcoming Obstacles – बाधा/विजय – bādhā/vijaya</li>
            <li>Enemies of the ego – अहंकार के विरोधी</li>
          </ul>

          <h2>Practical Notes</h2>
          <p>
The Sixth House (Ari Bhava) governs enemies, competition, debt, illness, and the daily service or work environment. Uniquely, this is a dusthāna where malefic planets such as Mars, Saturn, Rahu, or Ketu often perform well. Their aggressive and resilient nature helps the native fight enemies, overcome litigation, manage debt, and resist disease, making them effective conquerors of challenges.
In contrast, strong benefic planets like Jupiter or the Moon may struggle here, sometimes increasing sensitivity to illness or making it harder to overcome opposition unless they are very well placed or strongly aspected. Venus, however, is often considered a functional benefic exception in the 6th house—especially when unafflicted—supporting harmony at work, recovery, and service without weakening competitive strength.</p>
        </HomeRow>

        <HomeRow
          id="house6-section-2"
          imgSrc="/images/Raghuvansh.jpg"
          imgAlt="Lord Rama - Sixth House example"
          leftColWidth={320}
          imgStyle={{ height: 300, maxHeight: 300, objectFit: "contain" }}
        >
          <h2>Lord Rama’s Sixth House Example</h2>
          <p>
            In Lord Rama’s chart, the 6th house placements show how he faced opponents and overcame obstacles through discipline and duty. The house also reflects service and challenges that shaped his capacity for endurance and righteousness.
          </p>

          <p>
            Lord Rama’s 6th bhava ruler is <strong>Jupiter</strong>, which also rules his <strong>9th house</strong> of higher learning. On one hand, as 9th lord Jupiter grants higher knowledge, status, and learned teachers: his father King Dasharatha, and gurus Vashishtha (family priest and educator), Vishvamitra (who taught advanced martial arts and divine weaponry), Agastya (who provided celestial weapons), Bharadwaj (who offered sanctuary and guidance during exile), and Valmiki (who later taught his sons Lava and Kusha and recorded the Ramayana). This role links Jupiter to kingship, respect from brahmins and sages, and the transmission of Vedic wisdom.
          </p>

          <p>
            On the other hand, as exalted 6th lord Jupiter brings strong enemies and obstacles: powerful adversaries such as Ravana, Kumbhakarna, Indrajit, Khara, Dushana, Tataka, and Maricha; and major trials like Kaikeyi’s fourteen‑year exile, Sita’s abduction, the ocean barrier, and the boons protecting his foes. Jupiter’s dual role (9th and exalted 6th lord in lagna) explains why he both attracts learned allies and faces formidable enemies, and why higher learning and dharma ultimately help overcome those challenges. Jupiter’s drishti to the 7th house also supports brahmacharya tendencies, especially when Mangal occupies the 7th.
          </p>

          <h2>🛠️ Sixth House + Health, Debt & Service</h2>
          <p>
            Planets in Ripu Bhava (the Sixth House) shape experiences related to illness, debt, enemies, service, and daily routines. Malefic planets often perform well here, helping one confront enemies, overcome debt and legal issues, and build resilience against disease. Strong benefic planets may sometimes struggle in this house, potentially increasing sensitivity to illness or difficulty overcoming opposition, unless very well placed or supported by aspects.
          </p>

          <h3>Essence</h3>
          <p>
            👉 The 6th house does not break you—it trains you.<br />
            👉 यह भाव गिराता नहीं, गिराने की शक्ति देता है。
          </p>

          <h3>Ari (अरि)</h3>
          <p>
            A + Ri<br />
            A = against<br />
            Ri = rise / movement<br />
            👉 Ari = one who rises against → enemy, rival, opposition
          </p>

          <h3>Śatru (शत्रु)</h3>
          <p>
            Śa + Tru<br />
            Śa = harm<br />
            Tru = restrain / bind<br />
            👉 Śatru = one who harms but can be restrained → controllable enemy
          </p>

          <h3>Ripu (रिपु)</h3>
          <p>
            Ri + Pu<br />
            Ri = deceive / corrupt<br />
            Pu = spoil / weaken<br />
            👉 Ripu = corrupting enemy → inner vices, hidden opposition
          </p>

          <h3>Zatru / Śatru (जत्रु / शत्रु)</h3>
          <p>
            Za / Śa = strike / harm<br />
            Tru = restrain<br />
            👉 Zatru / Śatru = harmful opponent → destroyer of stability
          </p>

          <h3>Roga (रोग)</h3>
          <p>
            Ro + Ga<br />
            Ro = blockage<br />
            Ga = flow / movement<br />
            👉 Roga = blocked flow → illness, disease
          </p>
        </HomeRow>

        <HomeRow
          id="house6-section-3"
          imgSrc="/images/ari1.jpg"
          imgAlt="Ari Bhava – service and health"
          leftColWidth={320}
          imgStyle={{ height: 300, maxHeight: 300, objectFit: "cover" }}
        >
          <h3>Vyādhi (व्याधि)</h3>
          <p>
            Vi + Ādhi<br />
            Vi = spread<br />
            Ādhi = affliction<br />
            👉 Vyādhi = spreading affliction → chronic disease
          </p>

          <h3>Kṣata (क्षत)</h3>
          <p>
            Kṣa + Ta<br />
            Kṣa = damage<br />
            Ta = state / condition<br />
            👉 Kṣata = damaged state → wound, injury, trauma
          </p>

          <h3>Girāna (गिराना)</h3>
          <p>
            Gi + Rā + Na<br />
            Gi = fall<br />
            Rā = force<br />
            Na = act<br />
            👉 Girāna = act of causing a fall → defeat, subdue
          </p>

          <h3>Ṛṇa (ऋण)</h3>
          <p>
            Ṛ + Ṇa<br />
            Ṛ = duty<br />
            Ṇa = bond<br />
            👉 Ṛṇa = bonded duty → debt, karmic obligation
          </p>

          <h3>Sevā (सेवा)</h3>
          <p>
            Se + Vā<br />
            Se = dedication<br />
            Vā = action<br />
            👉 Sevā = dedicated action → service, daily work
          </p>

          <h3>Yuddha (युद्ध)</h3>
          <p>
            Yu + Dha<br />
            Yu = join / engage<br />
            Dha = hold firm<br />
            👉 Yuddha = engaged struggle → battle, competition, litigation
          </p>

          <h3>Ṣaṭkoṇa (षट्कोण)</h3>
          <p>
            Ṣaṭ + Koṇa<br />
            Ṣaṭ = six<br />
            Koṇa = angle<br />
            👉 Ṣaṭkoṇa = sixth angle → house of conflict and correction
          </p>

          <h3>Śatrur-gṛha (शत्रुर्गृह)</h3>
          <p>
            Śatru + Gṛha<br />
            Śatru = enemy<br />
            Gṛha = house<br />
            👉 Śatrur-gṛha = house of enemies → Sixth House
          </p>

          <h3>Protective Power of the 6th House</h3>
          <p>
            👉 The 6th house protects against enemy, sickness, sorrow, and debt by giving resilience, discipline, and fighting spirit.<br />
            👉 यह भाव कष्ट से रक्षा करना सिखाता है।
          </p>

          <h3>Career & Work Significance</h3>
          <p>
            👉 The 6th house is very good for jobs and service, because it is 9th from the 10th Bhāva (fortune of career).<br />
            👉 इसलिए यह भाव नौकरी, सेवा, और मेहनत से सफलता देता है。
          </p>

          <h2>🌟 Example of Strong Sixth House</h2>
          <p>
            <strong>Person with a strong 6th house:</strong> Highly disciplined, excels in their job or service, successfully manages debts or overcomes legal opposition, and is often dedicated to a health regimen or helping the marginalized. They have the power to conquer their enemies (internal or external).
          </p>

          <h2>✨ In simple words — 6th House (षष्ठ भाव)</h2>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            The 6th House (Ari Bhava / Ripu Bhava) governs enemies, debts, illness, daily work, and service.
            <br /><br />
            <strong>Positive effects:</strong> Resilience, discipline, problem‑solving, ability to overcome struggles, and success in competitive or service‑oriented fields (healers, lawyers, soldiers, athletes, etc.).
            <br /><br />
            <strong>Negative effects:</strong> Chronic illness, stress, debts, legal or workplace conflicts, and ongoing struggles with rivals; poorly placed benefics may reduce natural strength in these areas.
            <br /><br />
            <strong>Note:</strong> Malefics (Mars, Saturn, Rahu, Ketu) often perform well here, helping the native “conquer” difficulties. Benefics may struggle unless well‑placed.
          </p>
        </HomeRow>

        <HomeRow
          id="case-rama-sixth-house"
          imgSrc="/images/Rama.JPG"
          imgAlt="Lord Rama chart - sixth house case study"
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain" }}
        >
          <h2>Case Study: Lord Rama's Sixth House Endurance Pattern</h2>
          <p>
            This case study mirrors the Bhava 7 style: one real chart context, one practical
            interpretation layer, and one teaching layer. Lord Rama's 6th-house themes are read
            through enemies, duty pressure, health resilience, and disciplined response to adversity.
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li>
              <strong>Conflict handling:</strong> 6th-house strength is not just about fighting enemies,
              it is about controlled strategy under pressure.
            </li>
            <li>
              <strong>Duty over comfort:</strong> strong 6th signatures often show service, sacrifice,
              and repeated responsibility.
            </li>
            <li>
              <strong>Outcome logic:</strong> victory comes from disciplined repetition, not one-time luck.
            </li>
            <li>
              <strong>Teaching point:</strong> Ari Bhava matures through routine, ethics, and endurance.
            </li>
          </ul>
        </HomeRow>

        <HomeRow
          id="case-mahatma-gandhi-sixth-house"
          imgSrc="/images/case-study/gandhi-portrait.jpg"
          imgAlt="Mahatma Gandhi case study for 6th house themes"
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain" }}
        >
          <h2>Case Study: Mahatma Gandhi - Service, Discipline, and Conflict Mastery</h2>
          <p>
            <strong>Mahatma Gandhi</strong> represents a strong 6th-house life pattern where struggle is
            converted into disciplined service. Instead of reactive conflict, his framework used
            restraint, routine, and ethical persistence to overcome opposition.
          </p>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            Full case page: {" "}
            <a href="/case-study/mahatma-gandhi-sixth-house-case-study-vedic-astrology" target="_self" rel="noopener noreferrer">
              Mahatma Gandhi Sixth House Case Study
            </a>
            .
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li><strong>Service theme:</strong> public duty over personal comfort.</li>
            <li><strong>Enemy theme:</strong> strategic resistance instead of impulsive aggression.</li>
            <li><strong>Obstacle theme:</strong> repeated pressure handled through disciplined method.</li>
            <li><strong>Teaching point:</strong> mature Ari Bhava is controlled endurance in action.</li>
          </ul>
        </HomeRow>

        <HomeRow
          id="case-florence-nightingale-sixth-house"
          imgSrc="/images/case-study/florence-hering.jpg"
          imgAlt="Florence Nightingale case study for 6th house health and service"
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain" }}
        >
          <h2>Case Study: Florence Nightingale - Healing, Routine, and Seva</h2>
          <p>
            <strong>Florence Nightingale</strong> is a practical 6th-house model for health, service,
            and systems improvement. Her impact came through daily discipline, clinical order,
            and consistent work under difficult conditions.
          </p>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            Full case page: {" "}
            <a href="/case-study/florence-nightingale-sixth-house-case-study-vedic-astrology" target="_self" rel="noopener noreferrer">
              Florence Nightingale Sixth House Case Study
            </a>
            .
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li><strong>Health theme:</strong> disease control through practical method.</li>
            <li><strong>Work theme:</strong> repetitive duty with high standards.</li>
            <li><strong>Service theme:</strong> compassionate action backed by execution.</li>
            <li><strong>Teaching point:</strong> 6th-house strength is visible in everyday discipline.</li>
          </ul>
        </HomeRow>

        <HomeRow
          id="case-nelson-mandela-sixth-house"
          imgSrc="/images/case-study/mandela-1994.jpg"
          imgAlt="Nelson Mandela case study for 6th house adversity and victory"
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain" }}
        >
          <h2>Case Study: Nelson Mandela - Adversity, Law, and Long-Horizon Victory</h2>
          <p>
            <strong>Nelson Mandela</strong> reflects the 6th-house arc of prolonged conflict, legal
            pressure, and eventual moral victory through resilience. This pattern shows how Ari Bhava
            can transform severe opposition into disciplined, strategic progress.
          </p>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            Full case page: {" "}
            <a href="/case-study/nelson-mandela-sixth-house-case-study-vedic-astrology" target="_self" rel="noopener noreferrer">
              Nelson Mandela Sixth House Case Study
            </a>
            .
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li><strong>Litigation theme:</strong> law and institutional struggle as life battlefield.</li>
            <li><strong>Enemy theme:</strong> pressure handled with patience and structure.</li>
            <li><strong>Debt-to-duty theme:</strong> personal hardship converted into social responsibility.</li>
            <li><strong>Teaching point:</strong> strong 6th-house outcomes come from endurance plus ethics.</li>
          </ul>
        </HomeRow>

        <HomeRow
          id="case-donald-trump-sixth-house"
          imgSrc="/images/trumpchart-main.jpg"
          imgAlt="Donald Trump chart for Bhava 6 interpretation"
          leftContent={(
            <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
              <img src="/images/trumpchart-main.jpg" alt="Donald Trump chart snapshot" style={{ width: "100%", height: 110, objectFit: "cover", background: "#fff", borderRadius: 10 }} />
              <img src="/images/wiki/fighter_jet.jpg" alt="Modern fighter jet" style={{ width: "100%", height: 110, objectFit: "cover", background: "#fff", borderRadius: 10 }} />
              <img src="/images/wiki/aircraft_carrier.jpg" alt="Aircraft carrier" style={{ width: "100%", height: 110, objectFit: "cover", background: "#fff", borderRadius: 10 }} />
              <img src="/images/wiki/submarine.jpg" alt="Strategic submarine" style={{ width: "100%", height: 110, objectFit: "cover", background: "#fff", borderRadius: 10 }} />
              <img src="/images/wiki/mushroom_cloud.jpg" alt="High-stakes deterrence" style={{ width: "100%", height: 110, objectFit: "cover", background: "#fff", borderRadius: 10 }} />
              <img src="/images/nonwiki/f15_afterburner_nonwiki.jpg" alt="F-15 afterburner" style={{ width: "100%", height: 110, objectFit: "cover", background: "#fff", borderRadius: 10 }} />
              <img src="/images/nonwiki/aircraft_carrier_nonwiki.jpg" alt="Aircraft carrier non-wiki image" style={{ width: "100%", height: 110, objectFit: "cover", background: "#fff", borderRadius: 10 }} />
            </div>
          )}
          leftColWidth={400}
          imgStyle={{ height: 420, maxHeight: 420, objectFit: "contain" }}
        >
          <h2>Case Study: Donald Trump - Competition, Opposition, and Executive Combat Mode</h2>
          <p>
            <strong>Donald Trump</strong> is a contemporary public example of intense 6th-house
            expression: rivalry, legal confrontation, political opposition, and high-pressure
            competitive positioning. This is useful for understanding Ari Bhava in real-world
            leadership conditions.
          </p>
          <div style={{ margin: "10px 0 16px" }}>
            <img
              src="/images/trumpchart-main.jpg"
              alt="Donald Trump chart shown in right column"
              style={{ width: "100%", maxWidth: 340, height: "auto", borderRadius: 10, border: "1px solid #d7dee8", display: "block" }}
            />
          </div>
          <h3>Harsha Vipreet Rajyoga (6th Lord in 12th) - Applied Reading</h3>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            In this working interpretation, the <strong>6th lord Saturn</strong> is read in the
            <strong> 12th house</strong>, forming a <strong>Harsha Vipreet Rajyoga</strong> pattern.
            Classical logic: when the 6th lord goes to the 6th, 8th, or 12th, adversarial pressure can reverse over time.
            Enemies may rise strongly, yet eventually weaken through their own excess.
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li><strong>Enemy pattern:</strong> strong opponents, but self-defeating opposition cycles.</li>
            <li><strong>Health pattern:</strong> stress episodes can occur, but recovery potential remains active.</li>
            <li><strong>Service pattern:</strong> foreign/institutional struggle can still produce material gains.</li>
          </ul>

          <h3>Timing Note: Jupiter Dasha with Venus Bhukti (to October 2026)</h3>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            Based on the provided chart timeline, Jupiter maha-dasha runs from <strong>March 19, 2016</strong> to
            <strong> March 20, 2032</strong>, while Venus antardasha runs from <strong>February 1, 2024</strong> to
            approximately <strong>October 5, 2026</strong>. In this model, Venus in the 12th and its close link with Saturn
            can increase quarrels, legal/institutional friction, expenditure, and relationship pressure.
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li><strong>Enemy theme:</strong> persistent open opposition and conflict-oriented public narrative.</li>
            <li><strong>Litigation theme:</strong> repeated legal and procedural battles in public institutions.</li>
            <li><strong>Service-power theme:</strong> strong execution under pressure in administrative settings.</li>
            <li><strong>Teaching point:</strong> Bhava 6 can produce a survival-through-conflict leadership style.</li>
          </ul>
          <p style={{ marginTop: 8, color: "#0f2d45", fontWeight: 700 }}>
            Wnt to know when war will end as per his chart? We will answer soon.
          </p>
          <p style={{ color: "#5f6f82", lineHeight: 1.4, fontSize: 12 }}>
            <strong>Media Credits:</strong>{" "}
            <a href="https://commons.wikimedia.org/wiki/File:F-15_vertical_deploy.jpg" target="_blank" rel="noopener noreferrer">Fighter Jet (Public Domain)</a>{" | "}
            <a href="https://commons.wikimedia.org/wiki/File:An_F-A-18C_Hornet_launches_from_the_flight_deck_of_the_conventionally_powered_aircraft_carrier.jpg" target="_blank" rel="noopener noreferrer">Aircraft Carrier (Public Domain)</a>{" | "}
            <a href="https://commons.wikimedia.org/wiki/File:Submarine_M-296_2016_G2.jpg" target="_blank" rel="noopener noreferrer">Submarine (Public Domain)</a>{" | "}
            <a href="https://commons.wikimedia.org/wiki/File:Operation_Crossroads_Baker_Edit.jpg" target="_blank" rel="noopener noreferrer">Mushroom Cloud (Public Domain)</a>{" | "}
            <a href="https://www.flickr.com/photos/16638697@N00/276981732" target="_blank" rel="noopener noreferrer">F-15 Afterburner (Flickr, CC BY-SA)</a>{" | "}
            <a href="https://www.flickr.com/photos/48399297@N04/7844700644" target="_blank" rel="noopener noreferrer">Aircraft Carrier (Flickr, CC BY-SA)</a>
          </p>
        </HomeRow>

        <HomeRow
          id="yoga-harsha"
          imgSrc="/images/sahaj1.jpg"
          imgAlt="Harsha Yoga - 6th house strength"
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain" }}
        >
          <h2>Classic Yoga: Harsha Yoga (6th Lord in 6th, 8th, or 12th)</h2>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            In classical practice, <strong>Harsha Yoga</strong> is one form of Vipareeta result where
            adversity transforms into strength. It can support resistance to enemies, problem-solving
            ability, and recovery from disease/debt cycles when the overall chart supports it.
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li>Can increase resilience during litigation, workplace conflict, and competition.</li>
            <li>Can improve recovery capacity after health or debt setbacks.</li>
            <li>Works best when dasha and transit also support the same themes.</li>
            <li>Should be judged with full-chart context, not as a standalone guarantee.</li>
          </ul>
        </HomeRow>

        <HomeRow
          id="yoga-vipareeta-raja"
          imgSrc="/images/12-house3.jpg"
          imgAlt="Vipareeta Raja Yoga practical checklist for 6th house"
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain" }}
        >
          <h2>Yoga Framework: Vipareeta Raja Yoga in 6th-House Matters</h2>
          <p>
            The Bhava 6 equivalent of the Bhava 7 yoga block: use a practical filter before prediction.
            Vipareeta patterns can create rise after struggle, especially in service, legal battles,
            debt control, and survival-through-discipline themes.
          </p>
          <h3>Applied 6th-House Checklist</h3>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li>Check 6th lord dignity, house placement, and aspect pressure.</li>
            <li>Check Mars, Saturn, Rahu/Ketu involvement in 6th-house outcomes.</li>
            <li>Check dasha period for actual activation of conflict/repair themes.</li>
            <li>Check transit confirmation before concluding victory timing.</li>
            <li>Validate with real-life behavior: routine, discipline, and service mindset.</li>
          </ul>
        </HomeRow>

        <HomeRow
          id="yoga-neech-bhanga-sun-libra"
          imgSrc="/images/12-house2.png"
          imgAlt="Neecha Bhanga pattern for Sun in Libra lagna via Venus in 6th"
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain" }}
        >
          <h2>Yoga Note: Neecha Bhanga for Sun in Libra Lagna Through Exalted Venus in 6th</h2>
          <p style={{ color: "#274153", lineHeight: 1.6 }}>
            In <strong>Tula (Libra) lagna</strong>, the <strong>Sun is debilitated</strong> in Libra.
            A practical cancellation pattern can appear when <strong>Venus is exalted in the 6th house</strong>
            (Pisces), giving strong support through service, discipline, and problem-solving power.
          </p>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.6 }}>
            <li>
              <strong>Why this matters in Bhava 6:</strong> exalted Venus in the 6th can strengthen practical execution,
              health/service orientation, and conflict management capacity.
            </li>
            <li>
              <strong>Cancellation effect:</strong> weakened Sun expression (confidence/authority issues) can improve over time
              through disciplined work, duty, and visible competence.
            </li>
            <li>
              <strong>Result pattern:</strong> reputation rises after struggle, especially in service-driven professions,
              advisory roles, and structured environments.
            </li>
            <li>
              <strong>Important:</strong> confirm full-chart support (Sun strength, Venus dignity, aspects, dasha, and transit)
              before final prediction.
            </li>
          </ul>
        </HomeRow>

        <section
          style={{
            margin: "6px 0 18px",
            padding: "14px",
            borderRadius: 12,
            border: "1px solid #fdba74",
            background: "#fff7ed",
          }}
        >
          <h3 style={{ margin: "0 0 6px", color: "#7c2d12" }}>Need timing help for debt, enemies, or health issues?</h3>
          <p style={{ margin: "0 0 10px", color: "#9a3412", lineHeight: 1.5 }}>
            If this article fits your case, book a paid Ari Bhava reading for a clear plan.
          </p>
          <a
            href={bottomCtaLink}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-block",
              textDecoration: "none",
              background: "#15803d",
              color: "#fff",
              fontWeight: 700,
              padding: "10px 13px",
              borderRadius: 8,
              fontSize: 14,
            }}
          >
            Book Paid Ari Bhava Reading
          </a>
          <p style={{ margin: "8px 0 0", color: "#7c2d12", fontSize: 12, lineHeight: 1.4 }}>
            Only a few slots each day. Most messages get a reply in about 15 minutes during working hours.
          </p>
        </section>

      </div>
    </main>
  );
}