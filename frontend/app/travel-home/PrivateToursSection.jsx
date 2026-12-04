"use client";

import { useState } from "react";

const DESTINATIONS = [
	{
		name: "Lucknow",
		image: "/images/wiki/destinations/lucknow.jpg",
		source: "https://commons.wikimedia.org/wiki/File:Bara_Imambara,_Lucknow_3.jpg",
		href: "/travel-guide?src=popular_lucknow#travel-guide-form",
	},
	{
		name: "Ayodhya",
		image: "/images/wiki/destinations/ayodhya.jpg",
		source: "https://commons.wikimedia.org/wiki/File:Sarayu_River_night_view,_Ayodhya_001.jpg",
		href: "/travel-guide?src=popular_ayodhya#travel-guide-form",
	},
	{
		name: "Varanasi",
		image: "/images/wiki/destinations/varanasi.jpg",
		source: "https://commons.wikimedia.org/wiki/File:Varanasi_Munshi_Ghat3.jpg",
		href: "/travel-guide?src=popular_varanasi#travel-guide-form",
	},
	{
		name: "Agra & Taj Mahal",
		image: "/images/wiki/destinations/agra.jpg",
		source: "https://commons.wikimedia.org/wiki/File:Taj_Mahal,_Agra,_India_edit2.jpg",
		href: "/taj-mahal-agra-from-lucknow?src=popular_agra",
	},
	{
		name: "Jaipur",
		image: "/images/wiki/destinations/jaipur.jpg",
		source: "https://commons.wikimedia.org/wiki/File:East_facade_Hawa_Mahal_Jaipur_from_ground_level_(July_2022)_-_img_01.jpg",
		href: "/travel-guide?src=popular_jaipur#travel-guide-form",
	},
	{
		name: "Nainital & Uttarakhand",
		image: "/images/wiki/destinations/nainital.jpg",
		source: "https://commons.wikimedia.org/wiki/File:Naini_Lake,_Nainital,_Uttarakhand,_India.jpg",
		href: "/travel-guide?src=popular_nainital#travel-guide-form",
	},
	{
		name: "Kathmandu & Nepal",
		image: "/images/wiki/destinations/kathmandu.jpg",
		source: "https://commons.wikimedia.org/wiki/File:Kathmandu_3.jpg",
		href: "/travel-guide?src=popular_nepal#travel-guide-form",
	},
	{
		name: "Custom India Tour",
		image: "/images/travel14.jpeg",
		source: "",
		href: "/travel-guide?src=popular_custom#travel-guide-form",
	},
	{
		name: "Delhi",
		image: "/images/wiki/destinations/delhi.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Red_Fort",
		href: "/travel-guide?src=destination_delhi#travel-guide-form",
	},
	{
		name: "Mumbai",
		image: "/images/wiki/destinations/mumbai.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Gateway_of_India",
		href: "/travel-guide?src=destination_mumbai#travel-guide-form",
	},
	{
		name: "Prayagraj",
		image: "/images/wiki/destinations/prayagraj.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Triveni_Sangam",
		href: "/travel-guide?src=destination_prayagraj#travel-guide-form",
	},
	{
		name: "Rishikesh",
		image: "/images/wiki/destinations/rishikesh.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Rishikesh",
		href: "/travel-guide?src=destination_rishikesh#travel-guide-form",
	},
	{
		name: "Haridwar",
		image: "/images/wiki/destinations/haridwar.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Haridwar",
		href: "/travel-guide?src=destination_haridwar#travel-guide-form",
	},
	{
		name: "Dehradun",
		image: "/images/wiki/destinations/mussoorie.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Mussoorie",
		href: "/travel-guide?src=destination_dehradun#travel-guide-form",
	},
	{
		name: "Mussoorie",
		image: "/images/wiki/destinations/mussoorie.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Mussoorie",
		href: "/travel-guide?src=destination_mussoorie#travel-guide-form",
	},
	{
		name: "Jim Corbett",
		image: "/images/wiki/destinations/jimcorbett.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Jim_Corbett_National_Park",
		href: "/travel-guide?src=destination_corbett#travel-guide-form",
	},
	{
		name: "Kedarnath",
		image: "/images/KedarnathTerra.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Kedarnath_Temple",
		href: "/travel-guide?src=destination_kedarnath#travel-guide-form",
	},
	{
		name: "Udaipur",
		image: "/images/wiki/destinations/jaipur.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Udaipur",
		href: "/travel-guide?src=destination_udaipur#travel-guide-form",
	},
	{
		name: "Jodhpur",
		image: "/images/wiki/destinations/jaipur.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Jodhpur",
		href: "/travel-guide?src=destination_jodhpur#travel-guide-form",
	},
	{
		name: "Ranthambore",
		image: "/images/wiki/destinations/jimcorbett.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Ranthambore_National_Park",
		href: "/travel-guide?src=destination_ranthambore#travel-guide-form",
	},
	{
		name: "Srinagar & Kashmir",
		image: "/images/wiki/destinations/srinagar.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Dal_Lake",
		href: "/travel-guide?src=destination_srinagar#travel-guide-form",
	},
	{
		name: "Leh & Ladakh",
		image: "/images/wiki/destinations/leh.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Ladakh",
		href: "/travel-guide?src=destination_leh#travel-guide-form",
	},
	{
		name: "Goa",
		image: "/images/travel13.jpeg",
		source: "",
		href: "/travel-guide?src=destination_goa#travel-guide-form",
	},
	{
		name: "Munnar",
		image: "/images/wiki/destinations/munnar.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Munnar",
		href: "/travel-guide?src=destination_munnar#travel-guide-form",
	},
	{
		name: "Kolkata",
		image: "/images/wiki/destinations/kolkata.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Victoria_Memorial,_Kolkata",
		href: "/travel-guide?src=destination_kolkata#travel-guide-form",
	},
	{
		name: "Amritsar",
		image: "/images/travel14.jpeg",
		source: "",
		href: "/travel-guide?src=destination_amritsar#travel-guide-form",
	},
	{
		name: "Hampi",
		image: "/images/wiki/destinations/hampi.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Hampi",
		href: "/travel-guide?src=destination_hampi#travel-guide-form",
	},
	{
		name: "Mysuru",
		image: "/images/travel13.jpeg",
		source: "",
		href: "/travel-guide?src=destination_mysuru#travel-guide-form",
	},
	{
		name: "Darjeeling",
		image: "/images/wiki/destinations/nainital.jpg",
		source: "",
		href: "/travel-guide?src=destination_darjeeling#travel-guide-form",
	},
	{
		name: "Pokhara",
		image: "/images/wiki/destinations/kathmandu.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Pokhara",
		href: "/travel-guide?src=destination_pokhara#travel-guide-form",
	},
	{
		name: "Bhaktapur & Patan",
		image: "/images/wiki/destinations/bhaktapur.jpg",
		source: "https://commons.wikimedia.org/wiki/Category:Bhaktapur_Durbar_Square",
		href: "/travel-guide?src=destination_nepal_heritage#travel-guide-form",
	},
];

export default function PrivateToursSection() {
	const [destination, setDestination] = useState("Lucknow");
	const [date, setDate] = useState("");
	const [showAllDestinations, setShowAllDestinations] = useState(false);

	const message = [
		"Hello Himanshu, I want to customize a private India/Nepal tour.",
		`Destination: ${destination}`,
		`Preferred date: ${date || "Flexible / to be discussed"}`,
		"Please personalize the itinerary and contact me on WhatsApp.",
	].join("\n");

	const whatsappHref = `https://wa.me/919336254564?text=${encodeURIComponent(message)}`;

	return (
		<section
			id="private-tours"
			style={{
				marginBottom: 18,
				border: "1px solid #d7e1ec",
				borderRadius: 14,
				background: "#fff",
				boxShadow: "0 12px 30px rgba(15, 45, 74, 0.08)",
				overflow: "hidden",
			}}
		>
			<div
				style={{
					padding: "22px 24px 16px",
					textAlign: "center",
					background: "linear-gradient(135deg, #f5f9ff 0%, #fff 70%)",
				}}
			>
				<p
					style={{
						margin: "0 0 6px",
						color: "#0d47a1",
						fontWeight: 900,
						letterSpacing: "0.06em",
						fontSize: 12,
						textTransform: "uppercase",
					}}
				>
					Customizable Private Tours
				</p>
				<h2
					style={{
						margin: "0 auto",
						maxWidth: 760,
						color: "#17324f",
						fontSize: "clamp(24px, 4vw, 38px)",
						lineHeight: 1.15,
					}}
				>
					Simply Message Your Local Tour Guide to Personalize Your Tour
				</h2>
			</div>

			<div
				style={{
					display: "grid",
					gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
					gap: 10,
					padding: "14px 24px 12px",
					alignItems: "end",
				}}
			>
				<label style={{ display: "grid", gap: 6 }}>
					<span
						style={{
							color: "#1f2a44",
							fontWeight: 800,
							fontSize: 13,
						}}
					>
						Destination
					</span>
					<select
						value={destination}
						onChange={(event) => setDestination(event.target.value)}
						style={{
							width: "100%",
							padding: "11px 12px",
							borderRadius: 10,
							border: "1px solid #b7c7d8",
							background: "#fff",
							color: "#1f2a44",
						}}
					>
						{DESTINATIONS.map((item) => (
							<option key={item.name}>{item.name}</option>
						))}
					</select>
				</label>

				<label style={{ display: "grid", gap: 6 }}>
					<span
						style={{
							color: "#1f2a44",
							fontWeight: 800,
							fontSize: 13,
						}}
					>
						Date
					</span>
					<input
						type="date"
						value={date}
						onChange={(event) => setDate(event.target.value)}
						style={{
							width: "100%",
							boxSizing: "border-box",
							padding: "10px 12px",
							borderRadius: 10,
							border: "1px solid #b7c7d8",
							background: "#fff",
							color: "#1f2a44",
						}}
					/>
				</label>

				<a
					href={whatsappHref}
					target="_blank"
					rel="noopener noreferrer"
					style={{
						display: "inline-flex",
						minHeight: 43,
						alignItems: "center",
						justifyContent: "center",
						borderRadius: 10,
						background: "#16a34a",
						color: "#fff",
						fontWeight: 900,
						textDecoration: "none",
						textAlign: "center",
						padding: "10px 14px",
					}}
				>
					Start by Messaging Your Guide
				</a>
			</div>

			<div
				style={{
					position: "relative",
					display: "grid",
					gridTemplateColumns: "minmax(230px, 0.75fr) minmax(260px, 1.25fr)",
					alignItems: "stretch",
					gap: 0,
					minHeight: 260,
					borderTop: "1px solid #e8eef6",
					background: "linear-gradient(135deg, #fff7e8 0%, #f6fbff 100%)",
					overflow: "hidden",
				}}
			>
				<div
					style={{
						display: "flex",
						flexDirection: "column",
						justifyContent: "center",
						padding: "28px 26px",
						zIndex: 2,
					}}
				>
					<p style={{ margin: "0 0 8px", color: "#b45309", fontWeight: 900, fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase" }}>
						Your private trip, your pace
					</p>
					<h3 style={{ margin: 0, color: "#17324f", fontSize: "clamp(24px, 3vw, 38px)", lineHeight: 1.12 }}>
						Explore India &amp; Nepal with a trusted local travel companion
					</h3>
					<p style={{ margin: "12px 0 0", color: "#4a6071", lineHeight: 1.65, maxWidth: 420 }}>
						Personalized routes, verified transport, family-safe hotels and hidden local experiences—planned around your interests.
					</p>
				</div>

				<div
					style={{
						display: "grid",
						gridTemplateColumns: "1fr 0.72fr 0.72fr",
						gap: 8,
						padding: 10,
						minHeight: 260,
					}}
				>
					<img src="/images/wiki/destinations/varanasi.jpg" alt="Personalized Varanasi private tour with a local guide" loading="lazy" style={{ width: "100%", height: "100%", minHeight: 240, objectFit: "cover", borderRadius: 16, display: "block" }} />
					<div style={{ display: "grid", gridTemplateRows: "1fr 1fr", gap: 8 }}>
						<img src="/images/bmw5.jpeg" alt="India road trip travel companion" loading="lazy" style={{ width: "100%", height: "100%", minHeight: 116, objectFit: "cover", borderRadius: 14, display: "block" }} />
						<img src="/images/wiki/destinations/agra.jpg" alt="Agra and Taj Mahal private tour" loading="lazy" style={{ width: "100%", height: "100%", minHeight: 116, objectFit: "cover", borderRadius: 14, display: "block" }} />
					</div>
					<div style={{ display: "grid", gridTemplateRows: "1fr 1fr", gap: 8 }}>
						<img src="/images/Himanshu-Tiwari1.jpg" alt="Himanshu Tiwari personal local guide" loading="lazy" style={{ width: "100%", height: "100%", minHeight: 116, objectFit: "cover", borderRadius: 14, display: "block" }} />
						<img src="/images/wiki/destinations/kathmandu.jpg" alt="Kathmandu Nepal private tour destination" loading="lazy" style={{ width: "100%", height: "100%", minHeight: 116, objectFit: "cover", borderRadius: 14, display: "block" }} />
					</div>
				</div>
			</div>

			<div
				style={{
					display: "grid",
					gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
					borderTop: "1px solid #e8eef6",
				}}
			>
				{[
					["All Tours Customizable", "Start by messaging your guide"],
					["100% Private Tours", "Just you and your local guide"],
					["Quality Assured Guides", "Screened and verified via interviews"],
				].map(([title, copy]) => (
					<div
						key={title}
						style={{
							padding: "16px 20px",
							borderRight: "1px solid #e8eef6",
							textAlign: "center",
						}}
					>
						<div
							style={{
								color: "#0d366e",
								fontWeight: 900,
								fontSize: 14,
							}}
						>
							{title}
						</div>
						<div
							style={{
								color: "#64748b",
								fontSize: 12,
								lineHeight: 1.5,
								marginTop: 4,
							}}
						>
							{copy}
						</div>
					</div>
				))}
			</div>

			<div
				style={{
					padding: "18px 24px 24px",
					borderTop: "1px solid #e8eef6",
					background: "#fbfdff",
				}}
			>
				<h3
					style={{
						margin: "0 0 12px",
						color: "#17324f",
						fontSize: 20,
					}}
				>
					Popular India and Nepal Tour Destinations
				</h3>
				<div
					style={{
						display: "grid",
						gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
						gap: 12,
					}}
				>
					{DESTINATIONS.slice(0, showAllDestinations ? DESTINATIONS.length : 8).map((item) => (
						<a
							key={item.name}
							href={item.href}
							style={{
								position: "relative",
								display: "block",
								minHeight: 150,
								borderRadius: 12,
								overflow: "hidden",
								textDecoration: "none",
								border: "1px solid #dbe4ef",
								background: "#eaf0f7",
							}}
						>
							<img
								src={item.image}
								alt={`${item.name} private guide tour destination`}
								loading="lazy"
								style={{
									width: "100%",
									height: 150,
									objectFit: "cover",
									display: "block",
								}}
							/>
							<span
								style={{
									position: "absolute",
									left: 8,
									right: 8,
									bottom: 8,
									borderRadius: 8,
									background: "rgba(15, 23, 42, 0.82)",
									color: "#fff",
									padding: "8px 9px",
									fontWeight: 900,
									fontSize: 13,
									textAlign: "center",
									lineHeight: 1.25,
								}}
							>
								{item.name}
							</span>
							{item.source ? (
								<span
									style={{
										position: "absolute",
										right: 6,
										top: 6,
										borderRadius: 6,
										background: "rgba(255, 255, 255, 0.9)",
										color: "#334155",
										fontSize: 9,
										lineHeight: 1,
										padding: "5px 6px",
										fontWeight: 800,
									}}
								>
									Wikimedia
								</span>
							) : null}
						</a>
					))}
				</div>

				<div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
					<button
						type="button"
						onClick={() => setShowAllDestinations((current) => !current)}
						aria-expanded={showAllDestinations}
						style={{ minHeight: 46, padding: "11px 18px", borderRadius: 999, border: "1px solid #0d47a1", background: showAllDestinations ? "#fff" : "#0d47a1", color: showAllDestinations ? "#0d47a1" : "#fff", fontWeight: 900, cursor: "pointer", boxShadow: showAllDestinations ? "none" : "0 8px 18px rgba(13, 71, 161, 0.18)" }}
					>
						{showAllDestinations ? "Show Popular Destinations" : "View All India and Nepal Tour Destinations"}
					</button>
				</div>
			</div>
		</section>
	);
}
