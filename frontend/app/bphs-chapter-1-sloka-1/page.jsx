import { HomeRow } from "../components/HomeRow";

export const metadata = {
	title: "BPHS Chapter 1 Sloka 1",
	description: "Brihat Parashara Hora Shastra Chapter 1 Sloka 1 with simple meaning.",
	alternates: {
		canonical: "https://aheadterra.com/bphs-chapter-1-sloka-1",
	},
	openGraph: {
		title: "BPHS Chapter 1 Sloka 1",
		description: "Brihat Parashara Hora Shastra Chapter 1 Sloka 1 with simple meaning.",
		url: "https://aheadterra.com/bphs-chapter-1-sloka-1",
		images: [
			{
				url: "https://aheadterra.com/images/chapt1sloka1.jpg",
				width: 1200,
				height: 630,
				alt: "BPHS Chapter 1 Sloka 1",
			},
		],
	},
};

export default function BphsChapter1Sloka1Page() {
	return (
		<main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)" }}>
			<div style={{ width: "100%", maxWidth: 1360, margin: "0 auto", padding: "16px 8px 32px" }}>
				<HomeRow
					equalColumns
					leftColWidth={560}
					minHeight={360}
					label="BPHS CHAPTER 1 - SLOKA 1"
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
								src="/images/chapt1sloka1.jpg"
								alt="Brihat Parashara Hora Shastra Chapter 1 Sloka 1"
								style={{ display: "block", width: "100%", height: "100%", objectFit: "contain", background: "#ffffff" }}
							/>
						</div>
					}
				>
					<h2 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 24, lineHeight: 1.3 }}>Śloka</h2>
					<h3 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 22, lineHeight: 1.3 }}>Śloka 1</h3>
					<p style={{ margin: "0 0 12px", color: "#1f2937", fontSize: 17, lineHeight: 1.9 }}>
						अथैकदा मुनिश्रेष्ठं त्रिकालज्ञं पराशरम्।<br />
						पप्रच्छोपैत्य मैत्रेयः प्रणिपत्य कृताञ्जलिः॥१॥
					</p>

					<h4 style={{ margin: "12px 0 8px", color: "#0f172a", fontSize: 18, lineHeight: 1.3 }}>1. Simple Meaning:</h4>
					<p style={{ margin: 0, color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						One day, the student Maitreya went to the great wise teacher, Parashara, who knew everything about the
						past, present, and future. Maitreya folded his hands, bowed down with deep respect, and asked him a
						question.
					</p>
				</HomeRow>
			</div>
		</main>
	);
}
