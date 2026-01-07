import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function buildRedirectUrl(request, token, overrides = {}) {
  const nextUrl = new URL(request.url);
  const redirectUrl = new URL("/tarot/share", nextUrl.origin);
  const search = new URLSearchParams(nextUrl.search);
  const finalParams = new URLSearchParams();
  finalParams.set("p", token);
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

  const token = segments[0];
  const cacheBuster = segments[1];
  const redirectUrl = buildRedirectUrl(request, token, { cacheBuster });
  return NextResponse.redirect(redirectUrl, { status: 302 });
}
