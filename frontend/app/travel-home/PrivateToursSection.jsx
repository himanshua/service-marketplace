"use client";

import { useMemo, useState } from "react";
import { ALL_DESTINATIONS, FEATURED_DESTINATIONS } from "../destinations/destinationData";

export default function PrivateToursSection() {
	const [destinationQuery, setDestinationQuery] = useState("");
	const [selectedDestination, setSelectedDestination] = useState(null);
	const [date, setDate] = useState("");
	const [showSuggestions, setShowSuggestions] = useState(false);
	const [selectedServices, setSelectedServices] = useState(["Local itinerary & guide"]);

	const destinationSuggestions = useMemo(() => {
		const needle = destinationQuery.trim().toLowerCase();
		if (!needle) return [];
		return ALL_DESTINATIONS
			.filter((item) => [item.name, item.stateOrProvince, item.countryName, item.category].join(" ").toLowerCase().includes(needle))
			.slice(0, 8);
	}, [destinationQuery]);

	const message = [
		"Hello Himanshu, I want to customize a private India/Nepal tour.",
		`Destination: ${selectedDestination ? selectedDestination.name : "Not specified"}`,
		`Preferred date: ${date || "Flexible / to be discussed"}`,
		`Requested services: ${selectedServices.join(", ") || "Complete trip planning"}`,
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
					Plan a Private Trip with Your Local Travel Companion
				</h2>
			</div>

			<div
				style={{
					position: "relative",
					minHeight: 420,
					borderTop: "1px solid #e8eef6",
					overflow: "visible",
				}}
			>
				<img
					src="/images/travel17.jpg"
					alt="Scenic India and Himalayan travel landscape"
					width={1600}
					height={900}
					fetchPriority="high"
					className="travel17-hero-image"
					style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 58%", zIndex: 0 }}
				/>

				<div
					style={{
						position: "absolute",
						inset: 0,
						background: "linear-gradient(180deg, rgba(7, 18, 31, 0.08) 0%, rgba(7, 18, 31, 0.48) 100%)",
					}}
				/>

				<div
					className="travel17-search-panel"
					style={{
						position: "absolute",
						left: "50%",
						bottom: 30,
						transform: "translateX(-50%)",
						width: "calc(100% - 48px)",
						maxWidth: 860,
						zIndex: 10040,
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
						className="travel17-search-grid"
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
						<label style={{ position: "relative", display: "grid", gap: 3, padding: "4px 8px" }}>
							<span style={{ color: "#64748b", fontWeight: 800, fontSize: 11 }}>Where do you want to go?</span>
							<input
								value={destinationQuery}
								placeholder="Search city, destination or attraction..."
								onChange={(event) => { setDestinationQuery(event.target.value); setSelectedDestination(null); setShowSuggestions(true); }}
								onFocus={() => setShowSuggestions(true)}
								style={{ width: "100%", border: "none", outline: "none", background: "transparent", color: "#17324f", fontWeight: 900, fontSize: 15, padding: "5px 0" }}
							/>
							{showSuggestions && destinationQuery && destinationSuggestions.length > 0 && (
								<div style={{ position: "absolute", left: 0, right: 0, bottom: "calc(100% + 8px)", zIndex: 10050, maxHeight: 280, minWidth: 280, overflowY: "auto", border: "1px solid #d7e1ec", borderRadius: 10, background: "#fff", boxShadow: "0 12px 30px rgba(15,23,42,.28)" }}>
									{destinationSuggestions.map((item) => (
										<button key={`${item.country}-${item.slug}`} type="button" onClick={() => { setSelectedDestination(item); setDestinationQuery(item.name); setShowSuggestions(false); }} style={{ width: "100%", minHeight: 58, display: "flex", alignItems: "center", gap: 9, border: 0, borderBottom: "1px solid #eef2f7", background: "#fff", color: "#17324f", cursor: "pointer", textAlign: "left", padding: "7px 9px" }}>
											<img src={item.image || `/images/wiki/destinations/${item.slug}.jpg`} alt={`${item.name}, ${item.stateOrProvince}, ${item.countryName}`} onError={(event) => { event.currentTarget.style.display = "none"; }} style={{ width: 48, height: 44, borderRadius: 7, objectFit: "cover" }} />
											<span style={{ minWidth: 0 }}><strong style={{ display: "block", fontSize: 13 }}>{item.name}</strong><small style={{ color: "#64748b", fontSize: 11 }}>{item.stateOrProvince} · {item.countryName}</small></span>
										</button>
									))}
								</div>
							)}
						</label>

						<label style={{ display: "grid", gap: 3, padding: "4px 8px", borderLeft: "1px solid #dde6f1", borderRight: "1px solid #dde6f1" }}>
							<span style={{ color: "#64748b", fontWeight: 800, fontSize: 11 }}>Date</span>
							<input
								type="date"
								min={new Date().toISOString().slice(0, 10)}
								value={date}
								onChange={(event) => setDate(event.target.value)}
								style={{ width: "100%", border: "none", outline: "none", background: "transparent", color: "#17324f", fontWeight: 900, fontSize: 15, padding: "5px 0" }}
							/>
						</label>

						<a
							className="travel17-search-cta"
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
						{FEATURED_DESTINATIONS.map((item) => (
							<a
								key={item.name}
								href={`/destinations/${item.country}/${item.slug}?src=travel_home_featured`}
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
									<div style={{ fontSize: 10, opacity: 0.85, marginTop: 2 }}>{item.stateOrProvince} · {item.countryName}</div>
								</span>
							</a>
						))}
					</div>

					<div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
						<a
							href="/destinations?src=travel_home_view_all"
							style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 46, padding: "11px 18px", borderRadius: 999, border: "1px solid #0d47a1", background: "#0d47a1", color: "#fff", fontWeight: 900, textDecoration: "none", boxShadow: "0 8px 18px rgba(13, 71, 161, 0.18)" }}
						>
							Explore the Full Destination Directory
						</a>
					</div>
				</div>

				<div
					style={{
						padding: "0 24px 24px",
						borderTop: "1px solid #e8eef6",
						background: "#fff",
						display: "none",
					}}
				>
					<h3
						style={{
							margin: "0 0 16px",
							color: "#17324f",
							fontSize: 20,
						}}
					>
						Customize Your Travel Experience
					</h3>

					<div
						style={{
							display: "grid",
							gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
							gap: 12,
							marginBottom: 16,
						}}
					>
						<label
							style={{
								display: "flex",
								flexDirection: "column",
								gap: 4,
								padding: "12px 16px",
								borderRadius: 12,
								border: "1px solid #dbe4ef",
								background: "#f9fafb",
							}}
						>
							<span style={{ color: "#0d47a1", fontWeight: 700, fontSize: 14 }}>Local itinerary & guide</span>
							<span style={{ color: "#64748b", fontSize: 13, lineHeight: 1.4 }}>
								Personalize your tour with a local guide and customized itinerary.
							</span>
							<label style={{ display: "flex", alignItems: "center", gap: 8 }}>
								<input
									type="checkbox"
									checked={selectedServices.includes("Local itinerary & guide")}
									onChange={(e) => {
										const checked = e.target.checked;
										setSelectedServices((current) =>
											checked
												? [...current, "Local itinerary & guide"]
												: current.filter((service) => service !== "Local itinerary & guide")
										);
									}}
									style={{ width: 20, height: 20 }}
								/>
								<span style={{ color: "#17324f", fontWeight: 500, fontSize: 14 }}>
									{selectedServices.includes("Local itinerary & guide") ? "Included" : "Select"}
								</span>
							</label>
						</label>

						<label
							style={{
								display: "flex",
								flexDirection: "column",
								gap: 4,
								padding: "12px 16px",
								borderRadius: 12,
								border: "1px solid #dbe4ef",
								background: "#f9fafb",
							}}
						>
							<span style={{ color: "#0d47a1", fontWeight: 700, fontSize: 14 }}>Transportation</span>
							<span style={{ color: "#64748b", fontSize: 13, lineHeight: 1.4 }}>
								Comfortable and reliable transportation options for your tour.
							</span>
							<label style={{ display: "flex", alignItems: "center", gap: 8 }}>
								<input
									type="checkbox"
									checked={selectedServices.includes("Transportation")}
									onChange={(e) => {
										const checked = e.target.checked;
										setSelectedServices((current) =>
											checked
												? [...current, "Transportation"]
												: current.filter((service) => service !== "Transportation")
										);
									}}
									style={{ width: 20, height: 20 }}
								/>
								<span style={{ color: "#17324f", fontWeight: 500, fontSize: 14 }}>
									{selectedServices.includes("Transportation") ? "Included" : "Select"}
								</span>
							</label>
						</label>

						<label
						 style={{
								display: "flex",
								flexDirection: "column",
								gap: 4,
								padding: "12px 16px",
								borderRadius: 12,
								border: "1px solid #dbe4ef",
								background: "#f9fafb",
							}}
						>
							<span style={{ color: "#0d47a1", fontWeight: 700, fontSize: 14 }}>Accommodations</span>
							<span style={{ color: "#64748b", fontSize: 13, lineHeight: 1.4 }}>
								Comfortable and quality accommodations to suit your preferences.
							</span>
							<label style={{ display: "flex", alignItems: "center", gap: 8 }}>
								<input
									type="checkbox"
									checked={selectedServices.includes("Accommodations")}
									onChange={(e) => {
										const checked = e.target.checked;
										setSelectedServices((current) =>
											checked
												? [...current, "Accommodations"]
												: current.filter((service) => service !== "Accommodations")
										);
									}}
									style={{ width: 20, height: 20 }}
								/>
								<span style={{ color: "#17324f", fontWeight: 500, fontSize: 14 }}>
									{selectedServices.includes("Accommodations") ? "Included" : "Select"}
								</span>
							</label>
						</label>

						<label
							style={{
								display: "flex",
								flexDirection: "column",
								gap: 4,
								padding: "12px 16px",
								borderRadius: 12,
								border: "1px solid #dbe4ef",
								background: "#f9fafb",
							}}
						>
							<span style={{ color: "#0d47a1", fontWeight: 700, fontSize: 14 }}>Meals</span>
							<span style={{ color: "#64748b", fontSize: 13, lineHeight: 1.4 }}>
								Enjoy authentic local meals and beverages during your tour.
							</span>
							<label style={{ display: "flex", alignItems: "center", gap: 8 }}>
								<input
									type="checkbox"
									checked={selectedServices.includes("Meals")}
									onChange={(e) => {
										const checked = e.target.checked;
										setSelectedServices((current) =>
											checked
												? [...current, "Meals"]
												: current.filter((service) => service !== "Meals")
										);
									}}
									style={{ width: 20, height: 20 }}
								/>
								<span style={{ color: "#17324f", fontWeight: 500, fontSize: 14 }}>
									{selectedServices.includes("Meals") ? "Included" : "Select"}
								</span>
							</label>
						</label>
					</div>

					<div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
						<a
							href={whatsappHref}
							target="_blank"
							rel="noopener noreferrer"
							style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 56, borderRadius: 9, background: "#16a34a", color: "#fff", fontWeight: 900, textDecoration: "none", textAlign: "center", padding: "10px 14px", width: "100%" }}
						>
							Customize and Inquire via WhatsApp
						</a>
					</div>
				</div>
			</div>

			<div
				style={{
					marginTop: 20,
					padding: "20px",
					border: "1px solid #cbd8e8",
					borderRadius: 14,
					background: "linear-gradient(135deg, #f8fbff 0%, #fffaf3 100%)",
				}}
			>
				<p style={{ margin: "0 0 5px", color: "#0d47a1", fontWeight: 900, fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase" }}>
					Choose Your Travel Support
				</p>
				<h3 style={{ margin: "0 0 12px", color: "#17324f", fontSize: "clamp(20px, 3vw, 28px)" }}>
					Select the services you need
				</h3>
				<div
					style={{
						display: "grid",
						gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
						gap: 10,
					}}
				>
					{[
						"Local itinerary & guide",
						"Personal travel companion",
						"Street walking & food walk",
						"Temple, mosque & spiritual circuit",
						"Air ticket assistance",
						"Train ticket assistance",
						"Bus ticket assistance",
						"Family-safe hotel booking",
						"Homestay / guesthouse booking",
						"Car with licensed driver",
						"Need only a driver",
						"Personal route companion",
						"Airport/railway/bus pickup",
						"One-day local sightseeing",
						"Multi-day overland road trip",
						"Senior-citizen friendly itinerary",
						"Family with kids itinerary",
						"Solo / couple travel planning",
						"Foreign tourist trip support",
						"India to Nepal border route",
						"Hidden gems & local experiences",
						"Shopping and market planning",
						"Restaurant and local food planning",
						"Complete India/Nepal package",
					].map((service) => (
						<label
							key={service}
							style={{
								display: "flex",
								alignItems: "center",
								gap: 9,
								minHeight: 44,
								padding: "9px 11px",
								border: "1px solid #dde6f1",
								borderRadius: 10,
								background: selectedServices.includes(service) ? "#eaf2ff" : "#fff",
								color: "#1f2a44",
								fontWeight: 800,
								cursor: "pointer",
							}}
						>
							<input
								type="checkbox"
								checked={selectedServices.includes(service)}
								onChange={() => setSelectedServices((current) => current.includes(service) ? current.filter((item) => item !== service) : [...current, service])}
								style={{ width: 17, height: 17, accentColor: "#0d47a1" }}
							/>
							<span>{service}</span>
						</label>
					))}
				</div>

				<div
					style={{
						marginTop: 14,
						padding: "12px 14px",
						borderRadius: 10,
						border: "1px solid #d5e4d8",
						background: "#f3faf5",
						color: "#36513d",
						lineHeight: 1.65,
						fontSize: 13,
					}}
				>
					<strong>Transparent transport support:</strong> Personal Local Companion &amp; Trip Coordinator; a commercial AC cab/SUV with a licensed driver can be arranged through verified providers on actual bills, with no hidden commission. For a driver-only request, the guest’s vehicle eligibility and applicable permits are confirmed separately. We do not promote a private or white-plate vehicle as a commercial taxi.
				</div>

				<a
					href={whatsappHref}
					target="_blank"
					rel="noopener noreferrer"
					style={{
						display: "inline-flex",
						alignItems: "center",
						justifyContent: "center",
						minHeight: 46,
						marginTop: 14,
						padding: "11px 16px",
						borderRadius: 999,
						background: "#16a34a",
						color: "#fff",
						fontWeight: 900,
						textDecoration: "none",
					}}
				>
					Send Selected Services on WhatsApp
				</a>
			</div>
		</section>
	);
}
