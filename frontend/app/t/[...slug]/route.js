import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function safeDecode(segment) {
  if (typeof segment !== "string") return "";
  try {
    return decodeURIComponent(segment);
  } catch (_error) {
    return segment;
  }
}

function buildRedirectUrl(request, token, overrides = {}) {
  const nextUrl = new URL(request.url);
  const redirectUrl = new URL("/tarot/share", nextUrl.origin);
  const search = new URLSearchParams(nextUrl.search);
  const finalParams = new URLSearchParams();
  if (token) {
    finalParams.set("p", token);
  }
  const cacheBuster = overrides.cacheBuster || search.get("b");
  if (cacheBuster) {
    finalParams.set("b", cacheBuster);
  }
  search.forEach((value, key) => {
    if (key === "b" || key === "p") return;
    finalParams.set(key, value);
  });
  redirectUrl.search = finalParams.toString();
  return redirectUrl;
}

export function GET(request, { params }) {
  const rawSlug = params?.slug;
  const segments = Array.isArray(rawSlug)
    ? rawSlug
    : typeof rawSlug === "string" && rawSlug
      ? [rawSlug]
      : [];

  if (!segments.length || !segments[0]) {
    return NextResponse.json({ error: "Missing share token." }, { status: 400 });
  }

  const decodedToken = safeDecode(segments[0]).trim();
  if (!decodedToken) {
    return NextResponse.json({ error: "Invalid share token." }, { status: 400 });
  }
  const decodedCacheBuster = segments[1] ? safeDecode(segments[1]).trim() : "";
  const redirectUrl = buildRedirectUrl(request, decodedToken, { cacheBuster: decodedCacheBuster });
  return NextResponse.redirect(redirectUrl.toString(), { status: 302 });
}
