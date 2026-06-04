"use client";

import { useState } from "react";

export default function InlineShareButton({ url, title, text }) {
	const [copied, setCopied] = useState(false);

	const handleShare = async () => {
		const shareUrl = String(url || "").trim();
		if (!shareUrl) return;

		try {
			if (navigator.share) {
				await navigator.share({
					title: title || "Share",
					text: text || "",
					url: shareUrl,
				});
				return;
			}

			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(shareUrl);
				setCopied(true);
				setTimeout(() => setCopied(false), 1200);
			}
		} catch {
			// Ignore cancellation and clipboard errors.
		}
	};

	return (
		<button
			type="button"
			onClick={handleShare}
			style={{
				position: "absolute",
				top: 10,
				right: 10,
				border: "1px solid #1d4ed8",
				background: "#ffffff",
				color: "#1d4ed8",
				fontWeight: 700,
				fontSize: 12,
				padding: "6px 10px",
				borderRadius: 999,
				cursor: "pointer",
				zIndex: 2,
			}}
		>
			{copied ? "Copied" : "Share"}
		</button>
	);
}
