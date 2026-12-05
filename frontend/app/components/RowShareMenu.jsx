"use client";

import { useState } from "react";
import { compressToEncodedURIComponent } from "lz-string";

const SHARE_ORIGIN = "https://aheadterra.com";

function toAbsoluteImage(imagePath) {
	if (!imagePath || typeof imagePath !== "string") return "";
	const trimmed = imagePath.trim();
	if (!trimmed) return "";
	if (/^https?:\/\//i.test(trimmed)) return trimmed;
	if (trimmed.startsWith("/")) return `${SHARE_ORIGIN}${trimmed}`;
	return `${SHARE_ORIGIN}/${trimmed}`;
}

function buildPreviewShareUrl({ title, description, image, targetUrl }) {
	if (!image) return targetUrl;

	const payload = {
		t: title || "AheadTerra Share",
		d: description || `${title || "AheadTerra"} - shared from AheadTerra.`,
		i: toAbsoluteImage(image),
		m: "aheadterra",
		u: targetUrl || SHARE_ORIGIN,
	};

	const token = compressToEncodedURIComponent(JSON.stringify(payload));
	return token ? `${SHARE_ORIGIN}/share/preview/${token}` : targetUrl;
}

function buildWhatsappShareUrl(targetUrl) {
	try {
		const parsed = new URL(targetUrl || SHARE_ORIGIN, SHARE_ORIGIN);
		parsed.searchParams.set("utm_source", "whatsapp");
		parsed.searchParams.set("utm_medium", "share");
		parsed.searchParams.set("share_preview", Date.now().toString(36));
		return parsed.toString();
	} catch (_error) {
		return targetUrl || SHARE_ORIGIN;
	}
}

function buildFacebookShareUrl(targetUrl) {
	try {
		const parsed = new URL(targetUrl || SHARE_ORIGIN, SHARE_ORIGIN);
		parsed.searchParams.set("utm_source", "facebook");
		parsed.searchParams.set("utm_medium", "share");
		parsed.searchParams.set("fb_preview", Date.now().toString(36));
		return parsed.toString();
	} catch (_error) {
		return targetUrl || SHARE_ORIGIN;
	}
}

function buildLinkedinShareUrl(targetUrl) {
	try {
		const parsed = new URL(targetUrl || SHARE_ORIGIN, SHARE_ORIGIN);
		parsed.searchParams.set("utm_source", "linkedin");
		parsed.searchParams.set("utm_medium", "share");
		parsed.searchParams.set("li_preview", Date.now().toString(36));
		return parsed.toString();
	} catch (_error) {
		return targetUrl || SHARE_ORIGIN;
	}
}

export function RowShareMenu({ url, title, shareUrl, description, image }) {
	const [copyStatus, setCopyStatus] = useState("idle");
	const targetUrl = url || SHARE_ORIGIN;
	const resolvedShareUrl = shareUrl || buildPreviewShareUrl({ title, description, image, targetUrl });
	const whatsappShareUrl = buildWhatsappShareUrl(targetUrl);
	const facebookShareUrl = buildFacebookShareUrl(targetUrl);
	const linkedinShareUrl = buildLinkedinShareUrl(targetUrl);
	const encodedUrl = encodeURIComponent(resolvedShareUrl);
	const encodedFacebookUrl = encodeURIComponent(facebookShareUrl);
	const encodedLinkedinUrl = encodeURIComponent(linkedinShareUrl);
	const encodedTitle = encodeURIComponent(title);
	const encodedText = encodeURIComponent(`${whatsappShareUrl}\n${title}`);

	const shareLinks = [
		{ label: "WhatsApp", href: `https://api.whatsapp.com/send?text=${encodedText}` },
		{ label: "Telegram", href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}` },
		{ label: "X", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}` },
		{ label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedFacebookUrl}` },
		{ label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedLinkedinUrl}` },
		{ label: "Email", href: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(resolvedShareUrl)}` },
	];

	async function handleCopyLink() {
		try {
			if (typeof window === "undefined" || typeof navigator === "undefined" || !navigator.clipboard) {
				setCopyStatus("error");
				return;
			}

			await navigator.clipboard.writeText(resolvedShareUrl);
			setCopyStatus("copied");
		} catch (_error) {
			setCopyStatus("error");
		}

		try {
			if (typeof window !== "undefined") {
				window.setTimeout(() => setCopyStatus("idle"), 1500);
			}
		} catch (_timeoutError) {
			// Clipboard feedback is optional in restricted browser sandboxes.
		}
	}

	return (
		<details
			style={{
				position: "absolute",
				top: 10,
				right: 10,
				zIndex: 2,
				background: "rgba(255,255,255,0.96)",
				border: "1px solid #93c5fd",
				borderRadius: 10,
				padding: "4px 8px",
				minWidth: 145,
			}}
		>
			<summary style={{ cursor: "pointer", color: "#1d4ed8", fontWeight: 700, fontSize: 12 }}>Share</summary>
			<div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
				<button
					type="button"
					onClick={handleCopyLink}
					style={{
						display: "inline-flex",
						alignItems: "center",
						gap: 6,
						fontSize: 11,
						fontWeight: 700,
						padding: "5px 8px",
						borderRadius: 999,
						border: "1px solid #bfdbfe",
						background: "#eff6ff",
						color: "#1e3a8a",
						cursor: "pointer",
					}}
				>
					<svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
						<path
							d="M8 8V5C8 3.89543 8.89543 3 10 3H19C20.1046 3 21 3.89543 21 5V14C21 15.1046 20.1046 16 19 16H16"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
						<rect x="3" y="8" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2" />
					</svg>
					{copyStatus === "copied" ? "Copied" : copyStatus === "error" ? "Copy failed" : "Copy Link"}
				</button>
				{shareLinks.map((item) => (
					<a
						key={item.label}
						href={item.href}
						target="_blank"
						rel="noopener noreferrer"
						style={{
							textDecoration: "none",
							fontSize: 11,
							fontWeight: 700,
							padding: "5px 8px",
							borderRadius: 999,
							border: "1px solid #bfdbfe",
							background: "#eff6ff",
							color: "#1e3a8a",
							textAlign: "left",
						}}
					>
						{item.label}
					</a>
				))}
			</div>
		</details>
	);
}
