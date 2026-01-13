"use client";

import { useMemo } from 'react';
import "../globals.css";
import "../profile/profile.css";
import UniversalShareBar from '../components/UniversalShareBar.jsx';

export default function Page10Client() {
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin) ? window.location.origin : 'https://aheadterra.com';
  const sharePageUrl = `${origin}/share/10`;
  const shareImageUrl = `${origin}/images/First.png`;
  const pageShareChoices = ['page-share'];
  const pageShareImages = useMemo(() => ({
    'page-share': {
      label: 'First House (Lagna)',
      title: 'First House – Lagna / Tanu Bhava',
      description: 'Embodied identity, vitality, complexion, and the first impression you cast.',
      image: shareImageUrl,
      url: sharePageUrl,
      copy: `Learn about the First House and your Swa-Bhava: ${sharePageUrl}`,
    },
  }), [shareImageUrl, sharePageUrl]);

  return (
  return (
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <section
          style={{
            display: "flex",
            flexWrap: "wrap",
            minHeight: 260,
            background: "#fff",
            borderBottom: "2px solid #bdbdbd",
          }}
        >
          <div
            className="home-image-col"
            style={{
              flex: "0 0 360px",
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              justifyContent: "flex-start",
            }}
          >
            <img
              src="/images/First.png"
              alt="Lagna / Tanu Bhava"
              style={{
                width: "100%",
                maxWidth: 320,
                height: 220,
                objectFit: "cover",
                borderRadius: 12,
                boxShadow: "0 12px 26px rgba(0,0,0,0.18)",
              }}
            />
            <h2 style={{ color: "#0d47a1", margin: 0 }}>1st House – Lagna / Tanu Bhava</h2>
            <p style={{ margin: 0, color: "#555" }}>
              Embodied identity, vitality, complexion, and the first impression you cast.
            </p>
          </div>
          <div
            className="home-content-col"
            style={{
              flex: "1 1 260px",
              padding: "24px 32px",
              display: "flex",
              flexDirection: "column",
              gap: 18,
              justifyContent: "center",
            }}
          >
            <UniversalShareBar shareChoices={pageShareChoices} shareImages={pageShareImages} shareBaseUrl={sharePageUrl} />
            <h1>First House (Lagna) in Astrology: Swa-Bhava or स्व-भाव or Self-Bhava </h1>
            <p style={{ color: "#4a6071", lineHeight: 1.7 }}>
              The First House (Lagna) in astrology shows your Swa-Bhava — your nature, and identity (स्वभाव, व्यक्तित्व), and character.
              शील" (Sheel) का अर्थ आचरण या व्यवहार (demeanor/conduct) है, जबकि "सहज गुण" (Sahaj Gun) जन्मजात या अंतर्निहित विशेषता (innate quality/inherent trait) को संदर्भित करता है。
            </p>

            <h2>Lord Rama’s soft and gentle nature comes from his First House (Lagna), which reflects his Swa-Bhava.</h2>
            <p>
              Lord Rama, who is seen as very soft swabhav (nature) in Ramayana. This line is from Goswami Tulsidas's Ramcharitmanas:
              <br />
              <strong>अति कोमल रघुवीर स्वभाव</strong> – भगवान राम का स्वभाव बहुत कोमल, सौम्य और दयालु है。
              <br />
              <em>Ati komal Raghuveer swabhav – Lord Rama’s nature is extremely gentle, soft, and compassionate.</em>
            </p>
            <p>
              This verse describes how Ram's natural disposition and temperament are soft, kind, and merciful—free from harshness or cruelty and filled with
              immense love toward devotees.
            </p>

            <h2>Lord Rama’s First House</h2>
            <p>
              Lord Rama holds a soft Cancer rising (Swa/First Bhava) with Moon in its own sign and exalted Jupiter in the Lagna. The Lagna lord (Ascendant
              ruler) signals your physical constitution, personality imprint, and overall life path. A strong Lagna lord across varga charts often brings
              robust health, charisma, and resilience.
            </p>
            <p>
              His birth chart features Jupiter exalted in Cancer within{" "}
              <a href="https://aheadterra.com/17" target="_blank" rel="noopener noreferrer">
                Pushya Nakshatra
              </a>
              . Study Pushya to understand its nourishing influence.
            </p>

            <figure style={{ margin: "0 0 12px 0", textAlign: "center" }}>
              <img
                src="/images/Rama.JPG"
                alt="Birth chart of Lord Rama highlighting Lagna"
                style={{
                  width: "100%",
                  maxWidth: 360,
                  height: "auto",
                  borderRadius: 12,
                  boxShadow: "0 12px 26px rgba(0,0,0,0.18)",
                }}
              />
              <figcaption style={{ marginTop: 10, fontSize: 14, color: "#4a6071" }}>
                Birth chart of Lord Rama – see the First House with two most benefic planets blessing his Swabhava.
              </figcaption>
            </figure>

            <h2>First House and Success</h2>
            <p>
              Lagna shows success—known as <strong>chal paṛnā (चल पड़ना)</strong>, meaning the ability to rise, move forward, and take initiative. Planets in
              the First House plus the Ascendant ruler guide personal growth and forward momentum.
            </p>

            <div style={{ marginTop: 10 }}>
              <h2>Watch Related Video</h2>
              <h3>
                रामचरितमानसरुपी आकाश में पुष्य नक्षत्ररुपी वाल्मीकि मुनि कृत श्रीराम-स्तुति – ‘Shri Ram Stuti by Valmiki Muni in the sky in the form of
                Ramcharitmanas and Pushya Nakshatra.’
              </h3>

              <div style={{ position: "relative", paddingTop: "56.25%" }}>
                <iframe
                  src="https://www.youtube.com/embed/kyZ4_ugtZPA"
                  title="रामचरितमानसरुपी आकाश में पुष्य नक्षत्ररुपी वाल्मीकि मुनि कृत श्रीराम-स्तुति"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    borderRadius: 12,
                    boxShadow: "0 12px 26px rgba(0,0,0,0.18)",
                  }}
                />
              </div>
              <h3>सुतीक्ष्ण मुनि कृत श्रीराम-स्तुति (sutīkṣṇa muni kr̥ta śrīrāma-stuti) #RamcharitManas</h3>

              <div style={{ position: "relative", paddingTop: "56.25%" }}>
                <iframe
                  src="https://www.youtube.com/embed/528FNZne0O8"
                  title="सुतीक्ष्ण मुनि कृत श्रीराम-स्तुति (sutīkṣṇa muni kr̥ta śrīrāma-stuti) #RamcharitManas"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    borderRadius: 12,
                    boxShadow: "0 12px 26px rgba(0,0,0,0.18)",
                  }}
                />
              </div>
              <h3>अत्रि मुनि कृत श्रीराम स्तुति (atri muni kṛta śrīrāma stuti) #RamcharitManas</h3>
              <div style={{ position: "relative", paddingTop: "56.25%" }}>
                <iframe
                  src="https://www.youtube.com/embed/AERqMlH3ddU"
                  title="अत्रि मुनि कृत श्रीराम स्तुति (atri muni kṛta śrīrāma stuti) #RamcharitManas"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    borderRadius: 12,
                    boxShadow: "0 12px 26px rgba(0,0,0,0.18)",
                  }}
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}