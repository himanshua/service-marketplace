import { HomeRow } from "../components/HomeRow";

export const metadata = {
	title: "BPHS Chapter 1 - More",
	description: "Brihat Parashara Hora Shastra Chapter 1 extended overview and context.",
	alternates: {
		canonical: "https://aheadterra.com/bphs-chapter-1-more",
	},
	openGraph: {
		title: "BPHS Chapter 1 - More",
		description: "Brihat Parashara Hora Shastra Chapter 1 extended overview and context.",
		url: "https://aheadterra.com/bphs-chapter-1-more",
		images: [
			{
				url: "https://aheadterra.com/images/ch1sloka1.jpg",
				width: 1200,
				height: 630,
				alt: "BPHS Chapter 1 More",
			},
		],
	},
};

export default function BphsChapter1MorePage() {
	return (
		<main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)" }}>
			<div style={{ width: "100%", maxWidth: 1360, margin: "0 auto", padding: "16px 8px 32px" }}>
				<HomeRow
					equalColumns
					leftColWidth={560}
					minHeight={360}
					label="BPHS CHAPTER 1 - MORE"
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
								src="/images/ch1sloka1.jpg"
								alt="Brihat Parashara Hora Shastra Chapter 1"
								style={{ display: "block", width: "100%", height: "100%", objectFit: "contain", background: "#ffffff" }}
							/>
						</div>
					}
				>
					<h2 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 24, lineHeight: 1.3 }}>
						Brihat Parashara Hora Shastra (BPHS) - Chapter 1: The Creation (Srishti Krama Kathana)
					</h2>
					<p style={{ margin: "0 0 12px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						This chapter explains the spiritual origins of the universe, showing how the Supreme Lord created the{" "}
						<a href="https://aheadterra.com/9-graha-in-jyotisha-main-page" style={{ color: "#1d4ed8", fontWeight: 700 }}>planets</a>{" "}
						and human <a href="https://aheadterra.com/1" style={{ color: "#1d4ed8", fontWeight: 700 }}>souls</a>{" "}
						before teaching the actual rules of astrology.
					</p>
					<ul style={{ margin: 0, paddingLeft: 20, color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
						<li>Devotion is central to receiving and preserving this sacred knowledge.</li>
					</ul>
				</HomeRow>
			</div>
		</main>
	);
}
