import { HomeRow } from "../components/HomeRow";

const PAGE_URL = "https://aheadterra.com/Brihat Parashara Hora Shastra (BPHS)";
const BPHS_OVERVIEW_ROW_URL = `${PAGE_URL}#bphs-overview-row`;
const BPHS_CH1_ROW_URL = `${PAGE_URL}#bphs-ch1-row`;

function RowShareMenu({ url, title }) {
	const encodedUrl = encodeURIComponent(url);
	const encodedTitle = encodeURIComponent(title);
	const encodedText = encodeURIComponent(`${title} ${url}`);

	const shareLinks = [
		{ label: "WhatsApp", href: `https://api.whatsapp.com/send?text=${encodedText}` },
		{ label: "Telegram", href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}` },
		{ label: "X", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}` },
		{ label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
		{ label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
		{ label: "Email", href: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(url)}` },
	];

	return (
		<details
			style={{
				position: "absolute",
				top: 10,
				right: 10,
				zIndex: 2,
				background: "rgba(255,255,255,0.96)",
				border: "1px solid #93c5fd",
				borderRadius: 10,
				padding: "4px 8px",
			}}
		>
			<summary style={{ cursor: "pointer", color: "#1d4ed8", fontWeight: 700, fontSize: 12 }}>Share</summary>
			<div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8, maxWidth: 260 }}>
				{shareLinks.map((item) => (
					<a
						key={item.label}
						href={item.href}
						target="_blank"
						rel="noopener noreferrer"
						style={{
							textDecoration: "none",
							fontSize: 11,
							fontWeight: 700,
							padding: "5px 8px",
							borderRadius: 999,
							border: "1px solid #bfdbfe",
							background: "#eff6ff",
							color: "#1e3a8a",
						}}
					>
						{item.label}
					</a>
				))}
			</div>
		</details>
	);
}

export const metadata = {
	title: "Brihat Parashara Hora Shastra (BPHS)",
	description:
		"Vedic marriage prediction for single clients and clients with complicated relationship situations using Brihat Parashara Hora Shastra (BPHS) principles with D1 Lagna, D1 Chandra, and D9 Navamsa analysis.",
	keywords: [
		"Brihat Parashara Hora Shastra",
		"BPHS",
		"Vedic astrology",
		"Jyotish",
		"marriage prediction",
		"D1 Lagna",
		"D1 Chandra",
		"D9 Navamsa",
		"Parashara",
		"Maitreya",
		"Srishti Krama Kathana",
		"Chapter 1 Sloka 1",
	],
	alternates: {
		canonical: PAGE_URL,
	},
	openGraph: {
		title: "Brihat Parashara Hora Shastra (BPHS)",
		description:
			"Vedic marriage prediction for single clients and clients with complicated relationship situations using Brihat Parashara Hora Shastra (BPHS) principles with D1 Lagna, D1 Chandra, and D9 Navamsa analysis.",
		url: PAGE_URL,
		images: [
			{
				url: "https://aheadterra.com/images/charts/d1-aries-lagna-sample-share.svg",
				width: 1200,
				height: 630,
				alt: "Brihat Parashara Hora Shastra (BPHS)",
			},
		],
	},
};

export default function BrihatParasharaHoraShastraPage() {
	return (
		<main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)" }}>
			<div style={{ width: "100%", maxWidth: 1360, margin: "0 auto", padding: "16px 8px 32px" }}>

				<HomeRow
					id="bphs-overview-row"
					leftColWidth={380}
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
							<RowShareMenu url={BPHS_OVERVIEW_ROW_URL} title="BPHS Overview" />
							<img
								src="/images/bphs.jpg"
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
						<a href="https://aheadterra.com/Gamini - Jaimini Karak" style={{ color: "#1d4ed8", fontWeight: 700, marginLeft: 6 }}>
							Gamini - Jaimini Karak
						</a>
						<span> for another marriage-reading layer through karaka logic.</span>
					</p>

					<h2 style={{ margin: "18px 0 8px", color: "#0f172a", fontSize: 20, lineHeight: 1.25 }}>
						BPHS framework used
					</h2>
					<p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
						This page uses <a href="https://aheadterra.com/Brihat Parashara Hora Shastra (BPHS)" style={{ color: "#1d4ed8", fontWeight: 700 }}>BPHS</a>{" "}
						ideas to check house strength, <a href="https://aheadterra.com/9-graha-in-jyotisha-main-page" style={{ color: "#1d4ed8", fontWeight: 700 }}>planet</a>{" "}
						strength, and the link between <a href="https://aheadterra.com/d1-lagna-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D1</a>{" "}
						and <a href="https://aheadterra.com/d9-navamsa-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D9</a>,
						then gives simple marriage guidance.
					</p>
					<p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
						This page is a simple base. More BPHS shlokas, example cases, and relationship notes for single clients and
						clients with complicated relationship situations can be
						added here step by step.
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
							<RowShareMenu url={BPHS_CH1_ROW_URL} title="BPHS Chapter 1 - The Creation" />
							<img
								src="/images/ch1sloka1.jpg"
								alt="Brihat Parashara Hora Shastra Chapter 1 Sloka 1"
								style={{ display: "block", width: "100%", height: "100%", objectFit: "contain", background: "#ffffff" }}
							/>
						</div>
					}
				>
					<h2 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 24, lineHeight: 1.3 }}>
						Brihat Parashara Hora Shastra (BPHS) - Chapter 1: The Creation (Srishti Krama Kathana)
					</h2>
					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						This chapter explains the spiritual origins of the universe, showing how the Supreme Lord created the
						<a href="https://aheadterra.com/9-graha-in-jyotisha-main-page" style={{ color: "#1d4ed8", fontWeight: 700 }}>planets</a>{" "}
						and human <a href="https://aheadterra.com/1" style={{ color: "#1d4ed8", fontWeight: 700 }}>souls</a>{" "}
						before teaching the actual rules of astrology.
					</p>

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
				</HomeRow>
			</div>
		</main>
	);
}