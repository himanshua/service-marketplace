import React from 'react'

const SITE_BASE = 'https://aheadterra.com'

const SHARES = {
  planetpulse: {
    title: 'Your 2026 Focus',
    description: 'One clear focus — no mysticism. Reveal your focus for 2026.',
    image: `${SITE_BASE}/images/focus1.png`,
    url: `${SITE_BASE}/planetpulse`,
  },
  home: {
    title: 'AheadTerra — Focused services for your project',
    description: 'Explore services, discover creators, and get things done.',
    image: `${SITE_BASE}/images/focus1.png`,
    url: `${SITE_BASE}/`,
  },
  services: {
    title: 'Services — AheadTerra',
    description: 'Browse services and find the right provider for your needs.',
    image: `${SITE_BASE}/images/focus1.png`,
    url: `${SITE_BASE}/services`,
  },
  signup: {
    title: 'Sign up — AheadTerra',
    description: 'Create an account and start discovering services.',
    image: `${SITE_BASE}/images/focus1.png`,
    url: `${SITE_BASE}/signup`,
  },
}

function pickShare(slug) {
  if (!slug) return SHARES.home
  const key = String(slug).toLowerCase()
  return SHARES[key] || { title: 'AheadTerra', description: '', image: `${SITE_BASE}/images/focus1.png`, url: SITE_BASE }
}

async function fetchOgImage(url) {
  try {
    const res = await fetch(url, { method: 'GET' })
    if (!res.ok) return null
    const text = await res.text()
    // Try og:image, then twitter:image
    const ogMatch = text.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i)
    if (ogMatch && ogMatch[1]) return ogMatch[1]
    const twMatch = text.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["'][^>]*>/i)
    if (twMatch && twMatch[1]) return twMatch[1]
    return null
  } catch (e) {
    return null
  }
}

export async function generateMetadata({ params }) {
  const share = pickShare(params.slug)
  // prefer to extract the actual page image when possible
  let image = share.image
  try {
    const discovered = await fetchOgImage(share.url)
    if (discovered) image = discovered
  } catch (e) {
    // ignore and use fallback
  }

  return {
    title: share.title,
    description: share.description,
    openGraph: {
      title: share.title,
      description: share.description,
      url: share.url,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: share.title,
      description: share.description,
      images: [image],
    },
  }
}

export default function SharePage({ params }) {
  const share = pickShare(params.slug)
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <h1 style={{ marginTop: 0 }}>{share.title}</h1>
      <p>{share.description}</p>
      <p>
        <a href={share.url} style={{ color: '#1f2937' }}>Open the page</a>
      </p>
      <figure style={{ marginTop: 16 }}>
        <img src={share.image} alt={share.title} style={{ maxWidth: '100%', borderRadius: 8 }} />
      </figure>
    </div>
  )
}
import React from "react";
import { shareItems } from "../data";

export async function generateMetadata({ params }) {
  const item = shareItems[params.slug] || shareItems["default"];
  const imageUrl =
    item.ogImage ||
    (item.image &&
      (item.image.startsWith("http")
        ? item.image
        : `https://aheadterra.com${item.image}`)) ||
    "https://aheadterra.com/images/default-share.png";

  return {
    title: item.title || "AheadTerra",
    description: item.description || "",
    openGraph: {
      title: item.title || "AheadTerra",
      description: item.description || "",
      url: `https://aheadterra.com/share/${params.slug}`,
      images: [
        {
          url: imageUrl,
          width: item.ogWidth || 1200,
          height: item.ogHeight || 630,
          alt: item.title || "share image",
        },
      ],
      siteName: "AheadTerra",
    },
    twitter: {
      card: "summary_large_image",
      title: item.title || "AheadTerra",
      description: item.description || "",
      images: [imageUrl],
    },
  };
}

export default function SharePage({ params }) {
  const item = shareItems[params.slug] || shareItems["default"];
  const imageUrl =
    item.ogImage ||
    (item.image &&
      (item.image.startsWith("http")
        ? item.image
        : `https://aheadterra.com${item.image}`));

  return (
    <main style={{ padding: 24 }}>
      <h1>{item.title}</h1>
      <p>{item.description}</p>

      {/* Server-rendered image so Facebook/OG scrapers get a concrete <img> */}
      {imageUrl && (
        <div style={{ marginTop: 16 }}>
          <img
            src={imageUrl}
            alt={item.title || "share image"}
            style={{ maxWidth: "100%", height: "auto" }}
          />
        </div>
      )}
    </main>
  );
}