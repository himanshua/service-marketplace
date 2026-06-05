import { HomeRow } from "../components/HomeRow";
import { RowShareMenu } from "../components/RowShareMenu";
import Link from "next/link";

const PAGE_URL = "https://aheadterra.com/bphs-chapter1";
const BPHS_OVERVIEW_ROW_URL = `${PAGE_URL}?share=bphs-overview#bphs-overview-row`;
const BPHS_CH1_ROW_URL = `${PAGE_URL}?share=bphs-ch1#bphs-ch1-row`;
const BPHS_OVERVIEW_SHARE_URL = "https://aheadterra.com/share/bphs-overview-row";
const BPHS_CH1_SHARE_URL = "https://aheadterra.com/share/bphs-ch1-row";
const BPHS_DEFAULT_OG_IMAGE = "https://aheadterra.com/images/ch1sloka1.jpg";
const BPHS_OVERVIEW_OG_IMAGE = "https://aheadterra.com/images/ch1sloka1.jpg";
const BPHS_CH1_OG_IMAGE = "https://aheadterra.com/images/chapt1sloka1.jpg";
const BPHS_DESCRIPTION =
	"Vedic marriage prediction for single clients and clients with complicated relationship situations using Brihat Parashara Hora Shastra (BPHS) principles with D1 Lagna, D1 Chandra, and D9 Navamsa analysis.";

function resolveShareVariant(searchParams) {
	const rawShare = searchParams?.share;
	const share = Array.isArray(rawShare) ? rawShare[0] : rawShare;

	if (share === "bphs-overview") {
		return {
			title: "BPHS Overview",
			image: BPHS_OVERVIEW_OG_IMAGE,
		};
	}

	if (share === "bphs-ch1") {
		return {
			title: "BPHS Chapter 1 - The Creation",
			image: BPHS_CH1_OG_IMAGE,
		};
	}

	return {
		title: "Brihat Parashara Hora Shastra (BPHS)",
		image: BPHS_DEFAULT_OG_IMAGE,
	};
}

export async function generateMetadata({ searchParams }) {
	const shareVariant = resolveShareVariant(searchParams);

	return {
		title: shareVariant.title,
		description: BPHS_DESCRIPTION,
	keywords: [
		"Brihat Parashara Hora Shastra",
		"BPHS",
		"Vedic astrology",
		"Jyotish",
		"Jyotisha",
		"marriage prediction",
		"Vedic marriage prediction",
		"marriage prediction by date of birth",
		"D1 Lagna",
		"D1 Chandra",
		"D9 Navamsa",
		"Navamsa marriage analysis",
		"Parashara",
		"Maitreya",
		"Srishti Krama Kathana",
		"Chapter 1 Sloka 1",
		"Chapter 1 Sloka 2",
		"BPHS Chapter 1",
		"hora shastra",
		"Hora",
		"Samhita",
		"Siddhanta",
		"Ganita",
		"Vedanga",
		"Triskandha Jyotisha",
		"Sanskrit sloka meaning",
	],
	alternates: {
		canonical: PAGE_URL,
	},
	openGraph: {
		title: shareVariant.title,
		description: BPHS_DESCRIPTION,
		url: PAGE_URL,
		images: [
			{
				url: shareVariant.image,
				width: 1200,
				height: 630,
				alt: shareVariant.title,
			},
		],
	},
	twitter: {
		card: "summary_large_image",
		title: shareVariant.title,
		description: BPHS_DESCRIPTION,
		images: [shareVariant.image],
	},
};
}

export default function BrihatParasharaHoraShastraPage() {
	return (
		<main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)" }}>
			<div className="bphs-vinyl-shell">
				<div className="bphs-vinyl-rail bphs-vinyl-left" aria-hidden="true">
					<div className="bphs-sticker bphs-flower" />
					<div className="bphs-sticker bphs-pankh" />
					<div className="bphs-sticker bphs-flower bphs-sticker-soft" />
					<div className="bphs-sticker bphs-pankh" />
					<div className="bphs-sticker bphs-flower" />
					<div className="bphs-sticker bphs-pankh bphs-sticker-soft" />
					<div className="bphs-sticker bphs-flower" />
					<div className="bphs-sticker bphs-pankh" />
					<div className="bphs-sticker bphs-flower bphs-sticker-soft" />
				</div>
				<div className="bphs-vinyl-rail bphs-vinyl-right" aria-hidden="true">
					<div className="bphs-sticker bphs-pankh" />
					<div className="bphs-sticker bphs-flower" />
					<div className="bphs-sticker bphs-pankh bphs-sticker-soft" />
					<div className="bphs-sticker bphs-flower" />
					<div className="bphs-sticker bphs-pankh" />
					<div className="bphs-sticker bphs-flower bphs-sticker-soft" />
					<div className="bphs-sticker bphs-pankh" />
					<div className="bphs-sticker bphs-flower" />
					<div className="bphs-sticker bphs-pankh bphs-sticker-soft" />
				</div>

				<div style={{ width: "100%", maxWidth: 1280, margin: "0 auto", padding: "16px 8px 32px", position: "relative", zIndex: 2 }}>

				<HomeRow
					id="bphs-overview-row"
					equalColumns
					leftColWidth={560}
					minHeight={360}
					label="BPHS MARRIAGE PREDICTION"
					leftContent={
						<div
							style={{
								position: "relative",
								border: "2px solid #111827",
								borderRadius: 10,
								overflow: "hidden",
								background: "#ffffff",
							}}
						>
							<RowShareMenu url={BPHS_OVERVIEW_ROW_URL} shareUrl={BPHS_OVERVIEW_SHARE_URL} title="BPHS Overview" />
							<img
								src="/images/ch1sloka1.jpg"
								alt="Brihat Parashara Hora Shastra"
								style={{ display: "block", width: "100%", height: "auto" }}
							/>
						</div>
					}
				>
					<h1 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 30, lineHeight: 1.2 }}>
						Bṛhat Parāśara Horā Śāstra (BPHS)
					</h1>
					<p style={{ margin: "0 0 6px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						by Maharṣi Parāśara
					</p>
					<p style={{ margin: "0 0 6px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						English translation and commentary: R. Santhanam
					</p>
					<p style={{ margin: "0 0 10px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						Modern English commentary 2026:{" "}
						<a href="mailto:himanshu@aheadterra.com" style={{ color: "#1d4ed8", fontWeight: 700 }}>
							himanshu@aheadterra.com
						</a>{" "}
						(HAT)
					</p>
					<p style={{ margin: "0 0 12px", color: "#1f2937", fontSize: 15, lineHeight: 1.7 }}>
						Core pillars:
						<a href="https://aheadterra.com/d1-lagna-chart" style={{ color: "#1d4ed8", marginLeft: 6 }}>D1 (Lagna)</a>
						<span> / </span>
						<a href="https://aheadterra.com/d1-rashi-chart" style={{ color: "#1d4ed8" }}>D1 (Chandra)</a>
						<span> / </span>
						<a href="https://aheadterra.com/d9-navamsa-chart" style={{ color: "#1d4ed8" }}>D9 (Navamsa)</a>
					</p>
					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
						Also study
						<a href="https://aheadterra.com/Gamini%20-%20Jaimini%20Karak" style={{ color: "#1d4ed8", fontWeight: 700, marginLeft: 6 }}>
							Gamini - Jaimini Karak
						</a>
						<span> for another marriage-reading layer through karaka logic.</span>
					</p>

					<h2 style={{ margin: "18px 0 8px", color: "#0f172a", fontSize: 20, lineHeight: 1.25 }}>
						BPHS framework used
					</h2>
					<p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
						This page uses <a href="https://aheadterra.com/bphs-chapter1" style={{ color: "#1d4ed8", fontWeight: 700 }}>BPHS</a>{" "}
						ideas to check house strength, <a href="https://aheadterra.com/9-graha-in-jyotisha-main-page" style={{ color: "#1d4ed8", fontWeight: 700 }}>planet</a>{" "}
						strength, and the link between <a href="https://aheadterra.com/d1-lagna-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D1</a>{" "}
						and <a href="https://aheadterra.com/d9-navamsa-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D9</a>, then gives simple marriage guidance.
					</p>
					<p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
						This page is a simple base. More BPHS shlokas, example cases, and relationship notes for single clients and clients with complicated relationship situations can be added here step by step.
					</p>

					<h2 style={{ margin: "18px 0 8px", color: "#0f172a", fontSize: 20, lineHeight: 1.25 }}>
						Brihat Parashara Hora Shastra (BPHS) - Chapter 1: The Creation (Srishti Krama Kathana)
					</h2>
					<p style={{ margin: "0 0 10px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						This chapter explains the spiritual origins of the universe, showing how the Supreme Lord created the <a href="https://aheadterra.com/9-graha-in-jyotisha-main-page" style={{ color: "#1d4ed8", fontWeight: 700 }}>planets</a> and human <a href="https://aheadterra.com/1" style={{ color: "#1d4ed8", fontWeight: 700 }}>souls</a> before teaching the actual rules of astrology.
					</p>
					<ul style={{ margin: "0 0 12px", paddingLeft: 20, color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						<li>devotion.</li>
					</ul>
					<p style={{ margin: 0 }}>
						<Link
							href="/bphs-chapter-1-more"
							style={{
								display: "inline-block",
								padding: "8px 14px",
								borderRadius: 999,
								background: "#1d4ed8",
								color: "#ffffff",
								textDecoration: "none",
								fontWeight: 700,
								fontSize: 13,
							}}
						>
							Read More
						</Link>
					</p>
				</HomeRow>

				<HomeRow
					id="bphs-ch1-row"
					equalColumns
					leftColWidth={560}
					minHeight={360}
					label="BPHS CHAPTER 1"
					leftContent={
						<div
							style={{
								position: "relative",
								border: "2px solid #111827",
								borderRadius: 10,
								overflow: "hidden",
								background: "#ffffff",
								flex: 1,
								display: "flex",
							}}
						>
							<RowShareMenu url={BPHS_CH1_ROW_URL} shareUrl={BPHS_CH1_SHARE_URL} title="BPHS Chapter 1 - The Creation" />
							<img
								src="/images/chapt1sloka1.jpg"
								alt="Brihat Parashara Hora Shastra Chapter 1 Sloka 1"
								style={{ display: "block", width: "100%", height: "100%", objectFit: "contain", background: "#ffffff" }}
							/>
						</div>
					}
				>
					<h3 style={{ margin: "12px 0 8px", color: "#0f172a", fontSize: 19, lineHeight: 1.3 }}>Sloka 1</h3>
					<p style={{ margin: "0 0 12px", color: "#1f2937", fontSize: 17, lineHeight: 1.9 }}>
						अथैकदा मुनिश्रेष्ठं त्रिकालज्ञं पराशरम्।<br />
						पप्रच्छोपैत्य मैत्रेयः प्रणिपत्य कृताञ्जलिः॥१॥
					</p>

					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						One day, the student Maitreya went to the great wise teacher, Parashara, who knew everything about the
						past, present, and future. Maitreya folded his hands, bowed down with deep respect, and asked him a
						question.
					</p>

					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						<a href="mailto:himanshu@aheadterra.com" style={{ color: "#1d4ed8", fontWeight: 700 }}>
							himanshu@aheadterra.com
						</a>{" "}
						commentary:
					</p>

					<p style={{ margin: "0 0 10px", color: "#1f2937", fontSize: 15, lineHeight: 1.7 }}>
						This opening teaches us the right way to study astrology.
					</p>

					<ul style={{ margin: "0 0 12px", paddingLeft: 20, color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						<li>Parashara is called trikālajña, one who knows the past, present, and future.</li>
						<li>Jyotisha is the science of time, karma, and results, so the teacher must understand time deeply.</li>
						<li>Maitreya approaches with humility, folded hands, and reverence before asking questions.</li>
						<li>This shows astrology is sacred knowledge, not an ordinary subject.</li>
						<li>The chapter introduces the guru-disciple tradition through Maitreya and Parashara.</li>
						<li>Divine knowledge should be sought with humility and devotion.</li>
					</ul>
					<p style={{ margin: 0 }}>
						<Link
							href="/bphs-chapter-1-sloka-1"
							style={{
								display: "inline-block",
								padding: "8px 14px",
								borderRadius: 999,
								background: "#1d4ed8",
								color: "#ffffff",
								textDecoration: "none",
								fontWeight: 700,
								fontSize: 13,
							}}
						>
							Read More
						</Link>
					</p>
				</HomeRow>

				<HomeRow
					id="bphs-ch1-sloka2-row"
					equalColumns
					leftColWidth={560}
					minHeight={360}
					label="BPHS CHAPTER 1 - SLOKA 2"
					leftContent={
						<div
							style={{
								position: "relative",
								border: "2px solid #111827",
								borderRadius: 10,
								overflow: "hidden",
								background: "#ffffff",
								flex: 1,
								display: "flex",
							}}
						>
							<img
								src="/images/ch1sloka2.jpg"
								alt="Brihat Parashara Hora Shastra Chapter 1 Sloka 2"
								style={{ display: "block", width: "100%", height: "100%", objectFit: "contain", background: "#ffffff" }}
							/>
						</div>
					}
				>
					<h3 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 22, lineHeight: 1.3 }}>Śloka 2</h3>
					<p style={{ margin: "0 0 10px", color: "#1f2937", fontSize: 17, lineHeight: 1.9, fontWeight: 700 }}>
						भगवन् परमं पुण्यं गुह्यं वेदाङ्गमुत्तमम्।<br />
						त्रिस्कन्धं ज्यौतिषं तस्य होरास्कन्धः प्रकीर्तितः॥ २॥
					</p>
					<p style={{ margin: "0 0 8px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						<strong>Simple Meaning:</strong>
					</p>
					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						Maitreya said: "O holy teacher! Astrology (Jyotisha) is supremely sacred, highly secretive, and the most excellent limb of the ancient Vedas. It is divided into three main branches, and among them, the branch called 'Hora' (predictive astrology for individuals) is the most glorious and renowned."
					</p>
					<p style={{ margin: "0 0 8px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						<strong>Notes and Commentary:</strong>
					</p>
					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						<a href="mailto:himanshu@aheadterra.com" style={{ color: "#1d4ed8", fontWeight: 700 }}>
							himanshu@aheadterra.com
						</a>{" "}
						commentary:
					</p>
					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						R. Santhanam explains that this verse serves to define exactly what Vedic Astrology is and how its vast knowledge is structured.
					</p>
					<ul style={{ margin: "0 0 12px", paddingLeft: 20, color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						<li>
							<strong>The Eye of the Vedas (Vedanga):</strong> The Vedas are the ancient scriptures of India, and they have six auxiliary disciplines (limbs) required to understand them. Jyotisha (Astrology) is considered the "Eye" of the Vedas because it gives humanity the vision to see the invisible forces of time and destiny.
						</li>
						<li>
							<strong>Highly Secretive (Guhyam):</strong> Maitreya calls it a secret science. This implies that the true predictive power of astrology is not meant for the arrogant or the greedy; it reveals its secrets only to the pure-hearted and devoted.
						</li>
						<li>
							<strong>The Three Branches (Triskandha):</strong> Santhanam breaks down the three massive pillars of astrology:
						</li>
						<li>
							<strong>Siddhanta (or Ganita):</strong> The intense mathematics and astronomy used to calculate the exact movements and longitudes of the planets in the sky.
						</li>
						<li>
							<strong>Samhita:</strong> Mundane astrology. This covers global events, predicting the weather, earthquakes, the rise and fall of political empires, and agricultural yields.
						</li>
						<li>
							<strong>Hora:</strong> Predictive astrology for individual human beings. This is the science of reading a specific birth chart to predict a person's lifespan, wealth, health, and destiny.
						</li>
					</ul>
					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						By stating this, Maitreya is politely focusing his request. He acknowledges the vastness of astrology but specifically asks Sage Parashara to teach him the ultimate secrets of <strong>Hora</strong> - how to decode individual human destiny.
					</p>
					<p style={{ margin: 0 }}>
						<Link
							href="/bphs-chapter-1-sloka-2"
							style={{
								display: "inline-block",
								padding: "8px 14px",
								borderRadius: 999,
								background: "#1d4ed8",
								color: "#ffffff",
								textDecoration: "none",
								fontWeight: 700,
								fontSize: 13,
							}}
						>
							Read More
						</Link>
					</p>
				</HomeRow>
				</div>

				<style>{`
					.bphs-vinyl-shell {
						position: relative;
						padding: 0 clamp(8px, 6vw, 120px);
					}

					.bphs-vinyl-rail {
						position: absolute;
						top: 0;
						bottom: 0;
						width: clamp(78px, 8vw, 110px);
						display: flex;
						flex-direction: column;
						align-items: center;
						justify-content: flex-start;
						gap: clamp(8px, 0.9vw, 14px);
						padding: 10px 8px;
						pointer-events: none;
						opacity: 0.98;
						z-index: 1;
						overflow: hidden;
						background:
							radial-gradient(circle at 50% 50%, rgba(250, 204, 21, 0.18) 0 10px, transparent 11px 100%),
							radial-gradient(circle at 0 50%, rgba(255, 247, 230, 0.22) 0 8px, transparent 9px 100%),
							radial-gradient(circle at 100% 50%, rgba(255, 247, 230, 0.22) 0 8px, transparent 9px 100%),
							repeating-linear-gradient(0deg, rgba(122, 16, 24, 0.95) 0 26px, rgba(145, 24, 33, 0.95) 26px 52px),
							repeating-linear-gradient(45deg, rgba(250, 204, 21, 0.14) 0 8px, transparent 8px 24px),
							repeating-linear-gradient(-45deg, rgba(255, 247, 230, 0.08) 0 8px, transparent 8px 24px),
							radial-gradient(circle at 50% 50%, #7f1d1d 0%, #5f0f17 100%);
						background-size: 56px 56px, 56px 56px, 56px 56px, auto, 56px 56px, 56px 56px, auto;
						border-left: 1px solid rgba(250, 204, 21, 0.35);
						border-right: 1px solid rgba(250, 204, 21, 0.35);
						box-shadow: inset 0 0 0 1px rgba(255, 247, 230, 0.08);
					}

					.bphs-vinyl-left {
						left: clamp(2px, 1.2vw, 12px);
					}

					.bphs-vinyl-right {
						right: clamp(2px, 1.2vw, 12px);
					}

					.bphs-sticker {
						width: clamp(54px, 5.3vw, 72px);
						height: clamp(54px, 5.3vw, 72px);
						border: 2px solid rgba(250, 204, 21, 0.55);
						box-shadow: 0 10px 24px rgba(69, 10, 10, 0.35);
						transform: rotate(-7deg);
						background-color: rgba(127, 29, 29, 0.92);
					}

					.bphs-sticker-soft {
						opacity: 0.86;
						transform: rotate(8deg);
					}

					.bphs-vinyl-rail .bphs-sticker:nth-child(3n) {
						transform: rotate(6deg) scale(0.96);
					}

					.bphs-vinyl-rail .bphs-sticker:nth-child(4n) {
						transform: rotate(-10deg) scale(0.9);
					}

					.bphs-flower {
						border-radius: 999px;
						background:
							radial-gradient(circle at 50% 50%, #fff7e6 0 10%, #facc15 11% 19%, transparent 20%),
							radial-gradient(circle at 50% 18%, #fde68a 0 10%, transparent 11%),
							radial-gradient(circle at 82% 50%, #fde68a 0 10%, transparent 11%),
							radial-gradient(circle at 50% 82%, #fde68a 0 10%, transparent 11%),
							radial-gradient(circle at 18% 50%, #fde68a 0 10%, transparent 11%),
							radial-gradient(circle at 25% 25%, rgba(255, 247, 230, 0.9) 0 7%, transparent 8%),
							radial-gradient(circle at 75% 25%, rgba(255, 247, 230, 0.9) 0 7%, transparent 8%),
							radial-gradient(circle at 75% 75%, rgba(255, 247, 230, 0.9) 0 7%, transparent 8%),
							radial-gradient(circle at 25% 75%, rgba(255, 247, 230, 0.9) 0 7%, transparent 8%),
							linear-gradient(145deg, #991b1b, #7f1d1d);
					}

					.bphs-pankh {
						width: clamp(50px, 4.8vw, 66px);
						height: clamp(74px, 7vw, 94px);
						border-radius: 999px 999px 70% 70%;
						clip-path: polygon(50% 0%, 76% 20%, 90% 52%, 72% 100%, 50% 84%, 28% 100%, 10% 52%, 24% 20%);
						background:
							radial-gradient(circle at 50% 22%, #fff7e6 0 10%, #facc15 11% 18%, #7f1d1d 19% 24%, transparent 25%),
							radial-gradient(circle at 50% 58%, rgba(255, 247, 230, 0.16) 0 12%, transparent 13%),
							linear-gradient(180deg, #fde68a 0%, #facc15 38%, #b91c1c 68%, #7f1d1d 100%);
					}

					@media (max-width: 1100px) {
						.bphs-vinyl-shell {
							padding: 0 8px;
						}

						.bphs-vinyl-rail {
							display: none;
						}
					}
				`}</style>
			</div>
		</main>
	);
}