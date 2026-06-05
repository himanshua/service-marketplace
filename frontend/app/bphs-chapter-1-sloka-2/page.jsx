import { HomeRow } from "../components/HomeRow";

export const metadata = {
	title: "BPHS Chapter 1 Sloka 2",
	description: "Brihat Parashara Hora Shastra Chapter 1 Sloka 2 with simple meaning and commentary.",
	alternates: {
		canonical: "https://aheadterra.com/bphs-chapter-1-sloka-2",
	},
	openGraph: {
		title: "BPHS Chapter 1 Sloka 2",
		description: "Brihat Parashara Hora Shastra Chapter 1 Sloka 2 with simple meaning and commentary.",
		url: "https://aheadterra.com/bphs-chapter-1-sloka-2",
		images: [
			{
				url: "https://aheadterra.com/images/ch1sloka2.jpg",
				width: 1200,
				height: 630,
				alt: "BPHS Chapter 1 Sloka 2",
			},
		],
	},
};

export default function BphsChapter1Sloka2Page() {
	return (
		<main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)" }}>
			<div style={{ width: "100%", maxWidth: 1360, margin: "0 auto", padding: "16px 8px 32px" }}>
				<HomeRow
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
					<h3 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 22, lineHeight: 1.3 }}>Sloka 2</h3>
					<p style={{ margin: "0 0 12px", color: "#1f2937", fontSize: 17, lineHeight: 1.9 }}>
						भगवन् परमं पुण्यं गुह्यं वेदाङ्गमुत्तमम्।<br />
						त्रिस्कन्धं ज्यौतिषं तस्य होरास्कन्धः प्रकीर्तितः॥ २॥
					</p>
					<p style={{ margin: "0 0 8px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						<strong>Simple Meaning:</strong>
					</p>
					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						Maitreya said: "O holy teacher! Astrology (Jyotisha) is supremely sacred, highly secretive, and the most excellent limb of the ancient Vedas. It is divided into three main branches, and among them, the branch called 'Hora' (predictive astrology for individuals) is the most glorious and renowned."
					</p>
				</HomeRow>
			</div>
		</main>
	);
}
