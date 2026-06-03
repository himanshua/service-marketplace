import { HomeRow } from "../components/HomeRow";
import UniversalShareBar from "../components/UniversalShareBar";

const PAGE_URL = "https://aheadterra.com/Brihat Parashara Hora Shastra (BPHS)";

export const metadata = {
	title: "Brihat Parashara Hora Shastra (BPHS)",
	description:
		"Vedic marriage prediction for single clients and clients with complicated relationship situations using Brihat Parashara Hora Shastra (BPHS) principles with D1 Lagna, D1 Chandra, and D9 Navamsa analysis.",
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
			<div style={{ width: "100%", maxWidth: 1140, margin: "0 auto", padding: "16px 14px 32px" }}>
				<UniversalShareBar
					mode="inline"
					shareChoices={["bphs-vedic-marriage"]}
					shareImages={{
						"bphs-vedic-marriage": {
							label: "Brihat Parashara Hora Shastra (BPHS)",
							title: "Brihat Parashara Hora Shastra (BPHS)",
							description:
								"Vedic marriage prediction for single clients and clients with complicated relationship situations.",
							url: PAGE_URL,
							image: "/images/charts/d1-aries-lagna-sample-share.svg",
							copy: `Brihat Parashara Hora Shastra (BPHS): ${PAGE_URL}`,
						},
					}}
					shareBaseUrl={PAGE_URL}
				/>

				<HomeRow
					leftColWidth={380}
					minHeight={360}
					label="BPHS MARRIAGE PREDICTION"
					leftContent={
						<div
							style={{
								border: "2px solid #111827",
								borderRadius: 10,
								overflow: "hidden",
								background: "#ffffff",
							}}
						>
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
						This page uses BPHS ideas to check house strength, planet strength, and the link between D1 and D9,
						then gives simple marriage guidance.
					</p>
					<p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
						This page is a simple base. More BPHS shlokas, example cases, and relationship notes for single clients and
						clients with complicated relationship situations can be
						added here step by step.
					</p>
				</HomeRow>
			</div>
		</main>
	);
}