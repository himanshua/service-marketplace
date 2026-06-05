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
					<div style={{ marginTop: 16, color: "#1f2937", fontSize: 15, lineHeight: 1.75 }}>
						<p style={{ margin: "0 0 10px" }}>
							<a href="mailto:himanshu@aheadterra.com" style={{ color: "#1d4ed8", fontWeight: 700 }}>
								himanshu@aheadterra.com
							</a>{" "}
							commentary:
						</p>
						<p style={{ margin: "0 0 12px" }}>
							This chapter say that Here is exactly what each of the 3 words of first chapter name represents:
						</p>
						<p style={{ margin: "0 0 6px", fontWeight: 700 }}>1. Srishti (The "What") = The Creation</p>
						<ul style={{ margin: "0 0 12px", paddingLeft: 20 }}>
							<li>In the example: This is the House itself. It is the final thing that is being created.</li>
							<li>In the chapter: This is the Universe.</li>
						</ul>
						<p style={{ margin: "0 0 6px", fontWeight: 700 }}>2. Krama (The "How") = The Sequence / Order</p>
						<ul style={{ margin: "0 0 12px", paddingLeft: 20 }}>
							<li>In the example: This is the strict order you must follow to build the house. You have to lay the foundation first, then build the walls, and put the roof on last. You cannot build the roof before the foundation.</li>
							<li>In the chapter: This is the strict order in which the universe was built (Space first, then Air, then Fire, etc.).</li>
						</ul>
						<p style={{ margin: "0 0 6px", fontWeight: 700 }}>3. Kathana (The "Action") = The Story / Telling</p>
						<ul style={{ margin: "0 0 12px", paddingLeft: 20 }}>
							<li>In the example: This is me sitting down with you and telling you how I built the house.</li>
							<li>In the chapter: This is the author or the sage telling the reader the history.</li>
						</ul>
						<p style={{ margin: 0, fontWeight: 700 }}>
							When you put the 3 words together, it means: Telling (Kathana) the Order (Krama) of how the Universe (Srishti) was built.
						</p>
						<h3 style={{ margin: "16px 0 8px", color: "#0f172a", fontSize: 20, lineHeight: 1.35 }}>
							How This Applies to Your Life &amp; Our Readings
						</h3>
						<p style={{ margin: "0 0 12px" }}>
							When you sit down with me for a reading, we apply this exact ancient formula to your current life:
						</p>
						<blockquote
							style={{
								margin: "0 0 12px",
								padding: "10px 14px",
								borderLeft: "4px solid #1d4ed8",
								background: "#eff6ff",
								borderRadius: 8,
								color: "#1e293b",
							}}
						>
							We use our own inner divine power to shape our destiny, but we must follow the universe&apos;s step-by-step timing (Krama). If we try to rush the planets or skip steps, we face obstacles along the way. By reading your chart and cards, I look at your soul&apos;s blueprint to tell you the story of your path (Kathana). This helps us steer your actions in the exact right direction to reach your ultimate goals. Step by step, we use this guidance to build your beautiful life, just like finally completing your dream house (Srishti).
						</blockquote>
						<p style={{ margin: 0 }}>
							Similarly, as God resides in us, we also create our own Srishti in life through right intention, right timing, and right action.
						</p>
					</div>
				</HomeRow>
			</div>
		</main>
	);
}
