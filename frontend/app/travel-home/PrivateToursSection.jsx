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
				<div
					style={{
						display: "inline-flex",
						alignItems: "center",
						justifyContent: "center",
						gap: 10,
						marginBottom: 10,
					}}
				>
					<img
						src="/images/Himanshuprofessional.jpeg"
						alt="Himanshu T., verified local tour guide"
						style={{
							width: 58,
							height: 68,
							objectFit: "cover",
							objectPosition: "center 18%",
							borderRadius: 10,
							border: "2px solid #fff",
							boxShadow: "0 5px 16px rgba(15, 23, 42, 0.18)",
						}}
					/>
					<div style={{ textAlign: "left", lineHeight: 1.25 }}>
						<div style={{ color: "#17324f", fontWeight: 900, fontSize: 15 }}>Himanshu T.</div>
						<div style={{ color: "#64748b", fontSize: 12, fontWeight: 700 }}>Verified Local Tour Guide</div>
					</div>
				</div>
				<h2
					style={{
						margin: "0 auto",
						maxWidth: 760,
						color: "#17324f",
						fontSize: "clamp(24px, 4vw, 38px)",
						lineHeight: 1.15,
					}}
				>
					Simply Message Himanshu T. to Personalize Your Tour
				</h2>
			</div>

			<div
				style={{
					position: "relative",
					minHeight: 420,
					borderTop: "1px solid #e8eef6",
					overflow: "hidden",
					backgroundImage: "url('/images/travel17.jpg')",
					backgroundSize: "cover",
					backgroundPosition: "center 58%",
				}}
			>
				<div
					style={{
						position: "absolute",
						inset: 0,
						background: "linear-gradient(180deg, rgba(7, 18, 31, 0.08) 0%, rgba(7, 18, 31, 0.48) 100%)",
					}}
				/>

				<div
					style={{
						position: "absolute",
						left: "50%",
						bottom: 30,
						transform: "translateX(-50%)",
						width: "calc(100% - 48px)",
						maxWidth: 860,
						zIndex: 2,
					}}
				>
					<p
						style={{
							margin: "0 0 9px",
							color: "#fff",
							textAlign: "center",
							fontSize: 13,
							fontWeight: 900,
							textShadow: "0 2px 10px rgba(0, 0, 0, 0.55)",
						}}
					>
						Plan a private trip with your local travel companion
					</p>
					<div
						style={{
							display: "grid",
							gridTemplateColumns: "minmax(170px, 1fr) minmax(160px, 0.72fr) minmax(210px, 0.9fr)",
							alignItems: "stretch",
							gap: 8,
							padding: 8,
							borderRadius: 14,
							background: "rgba(255,255,255,0.96)",
							boxShadow: "0 14px 38px rgba(0, 0, 0, 0.28)",
						}}
					>
						<label style={{ display: "grid", gap: 3, padding: "4px 8px" }}>
							<span style={{ color: "#64748b", fontWeight: 800, fontSize: 11 }}>Destination</span>
							<select
								value={destination}
								onChange={(event) => setDestination(event.target.value)}
								style={{ width: "100%", border: "none", outline: "none", background: "transparent", color: "#17324f", fontWeight: 900, fontSize: 15, padding: "5px 0" }}
							>
								{DESTINATIONS.map((item) => <option key={item.name}>{item.name}</option>)}
							</select>
						</label>

						<label style={{ display: "grid", gap: 3, padding: "4px 8px", borderLeft: "1px solid #dde6f1", borderRight: "1px solid #dde6f1" }}>
							<span style={{ color: "#64748b", fontWeight: 800, fontSize: 11 }}>Date</span>
							<input
								type="date"
								value={date}
								onChange={(event) => setDate(event.target.value)}
								style={{ width: "100%", border: "none", outline: "none", background: "transparent", color: "#17324f", fontWeight: 900, fontSize: 15, padding: "5px 0" }}
							/>
						</label>

						<a
							href={whatsappHref}
							target="_blank"
							rel="noopener noreferrer"
							style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 56, borderRadius: 9, background: "#16a34a", color: "#fff", fontWeight: 900, textDecoration: "none", textAlign: "center", padding: "10px 14px" }}
						>
							Start by Messaging Your Guide
						</a>
					</div>
				</div>
			</div>

			<div>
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
			</div>
		</section>
	);
}
