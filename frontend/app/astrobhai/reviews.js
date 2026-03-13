// Reviews shown directly on AheadTerra should only include ones you have permission to repost.
// Add them to REVIEWS (optionally with rating and date).
export const REVIEWS = [];

// Public-facing “What my clients say” preview list.
// Kept as name/rating/date only (no review text) to avoid republishing third-party content.
export const NEBULA_REVIEW_SAMPLES = [
	{ name: "Elif", rating: 5, date: "Dec 12, 2025" },
	{ name: "Farah", rating: 5, date: "Nov 10, 2025" },
	{ name: "Gursimratpreet Kaur", rating: 5, date: "Oct 13, 2025" },
	{ name: "Tyion", rating: 5, date: "Sep 18, 2025" },
	{ name: "IS", rating: 5, date: "Sep 11, 2025" },
	{ name: "Chandni", rating: 1, date: "Jul 20, 2025" },
	{ name: "Christina", rating: 2, date: "Jul 13, 2025" },
	{ name: "Christina", rating: 3, date: "Jul 13, 2025" },
	{ name: "M", rating: 5, date: "Jul 10, 2025" },
	{ name: "IS", rating: 5, date: "Jul 8, 2025" },
	{ name: "Jew", rating: 5, date: "Jun 28, 2025" },
	{ name: "J81shortie", rating: 4, date: "Jun 28, 2025" },
	{ name: "Jew", rating: 5, date: "Jun 27, 2025" },
	{ name: "J81shortie", rating: 4, date: "Jun 23, 2025" },
	{ name: "Jew", rating: 5, date: "Jun 23, 2025" },
	{ name: "Jew", rating: 5, date: "Jun 21, 2025" },
	{ name: "Jew", rating: 5, date: "Jun 15, 2025" },
	{ name: "Holly_beavo", rating: 5, date: "Jun 14, 2025" },
	{ name: "Carol", rating: 5, date: "Jun 14, 2025" },
	{ name: "jalashley88", rating: 5, date: "Jun 8, 2025" },
];

// Fiverr review preview list.
// Keep it lightweight and anonymized (no direct quotes) unless you explicitly want to repost full text.
export const FIVERR_REVIEW_SAMPLES = [
	{
		name: "bedisimar",
		rating: 4.3,
		date: "2 weeks ago",
		country: "Canada",
		repeatClient: true,
		gig: "Astrology & Horoscope",
		text: "Every educated predictions. Simply love the delivery.",
	},
	{
		name: "assangar",
		rating: 5,
		date: "3 weeks ago",
		country: "United Kingdom",
		repeatClient: true,
		gig: "Astrology & Horoscope",
		text: "As usual very satisfied with the reading and quality",
	},
	{
		name: "assangar",
		rating: 5,
		date: "1 month ago",
		country: "United Kingdom",
		repeatClient: true,
		gig: "Astrology & Horoscope",
		text: "Very accurate and professional reading!",
	},
	{
		name: "rn_2442",
		rating: 5,
		date: "1 month ago",
		country: "United States",
		repeatClient: true,
		gig: "Astrology & Horoscope",
		text: "This is my third time working with this seller on one week. He has exceeded my expectations!",
	},
	{
		name: "rn_2442",
		rating: 5,
		date: "1 month ago",
		country: "United States",
		repeatClient: true,
		gig: "Astrology & Horoscope",
		text: "Again, Himanshu never disappoints!",
	},
	{
		name: "rn_2442",
		rating: 5,
		date: "1 month ago",
		country: "United States",
		repeatClient: false,
		gig: "Astrology & Horoscope",
		text: "Thank you for a great reading!",
	},
	{
		name: "siavashsefidvas",
		rating: 5,
		date: "",
		country: "",
		repeatClient: false,
		gig: "",
		text: "",
	},
];
