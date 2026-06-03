"use client";

import { useEffect, useMemo, useState } from "react";
import { HomeRow } from "../components/HomeRow";
import UniversalShareBar from "../components/UniversalShareBar";

const SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

const SHORT_PLANETS = {
  Sun: "Su",
  Moon: "Mo",
  Mars: "Ma",
  Mercury: "Me",
  Jupiter: "Ju",
  Venus: "Ve",
  Saturn: "Sa",
  Rahu: "Ra",
  Ketu: "Ke",
};

const DEFAULT_D1 = {
  ascSign: 0,
  title: "Sample D1 (Lagna) - Aries Lagna",
  chartTheme: { type: "solid", color: "#fee2e2" },
  placements: [
    { name: "Sun", sign: 0 },
    { name: "Moon", sign: 1 },
    { name: "Mars", sign: 2 },
    { name: "Mercury", sign: 3 },
    { name: "Jupiter", sign: 4 },
    { name: "Venus", sign: 5 },
    { name: "Saturn", sign: 6 },
    { name: "Rahu", sign: 7 },
    { name: "Ketu", sign: 8 },
  ],
};

const D1_PAGE_URL = "https://aheadterra.com/d1-lagna-chart";
const D1_PAGE_SHARE_KEY = "d1-lagna-page";
const D1_SAMPLE_SHARE_URL = "/d1-lagna-aries";
const D1_SAMPLE_SHARE_ABSOLUTE_URL = "https://aheadterra.com/d1-lagna-aries";
const D1_SHARE_IMAGE = "/images/charts/d1-aries-lagna-sample-share.svg";
const D1_PRIMARY_SHARE_SLUG = "d1-lagna-aries";
const D1_SAMPLE_SHARE_TITLE = "D1 Lagna Chart Basics: Ascendant, Houses and Moon Meaning";
const D1_SAMPLE_SHARE_DESCRIPTION =
  "D1 (Lagna) chart is the main birth chart used to judge temperament, life direction, marriage promise, and the basic strength of relationship houses. The sample chart stays visible here in a familiar HomeRow block.\n\n" +
  "House numbers are shown in the standard simple North-Indian template, and each house displays its sign and any graha currently placed there.\n\n" +
  "In this Aries rising sample, Moon in the 2nd house can give a strong face and voice. The 7th from the 2nd house is the 8th house, so the partner may show 8th-house traits like privacy or secrecy. Now generate your chart and check where your Moon is. Comment here or message me to know more.";

function buildExtraSampleShareDescription(summary) {
  return (
    "D1 (Lagna) chart is the main birth chart used to judge temperament, life direction, marriage promise, and the basic strength of relationship houses. This is one of the extended learning samples.\n\n" +
    "House numbers follow the standard North-Indian layout and each house displays its sign with graha placement markers so interpretation stays clear.\n\n" +
    `${summary} Now generate your chart and check where your Moon is. Comment here or message me to know more.`
  );
}

function getExtraSampleShareSlug(sample) {
  return `d1-lagna-sample-${sample.ascSign + 1}`;
}

function getExtraSampleShareImagePath(sample) {
  return `/images/charts/d1-lagna-sample-${sample.ascSign + 1}.svg`;
}

function buildPageShareImages(title, description) {
  return {
    [D1_PAGE_SHARE_KEY]: {
      label: title,
      title,
      description,
      url: D1_SAMPLE_SHARE_ABSOLUTE_URL,
      image: D1_SHARE_IMAGE,
      slug: D1_PRIMARY_SHARE_SLUG,
      copy: `${title}: ${D1_PAGE_URL}`,
    },
  };
}

const EXTRA_LAGNA_SAMPLES = [
  {
    rowNo: 3,
    ascSign: 1,
    title: "Sample D1 (Lagna) - Taurus Rising",
    chartTheme: { type: "solid", color: "#eaf4ff" },
    summary:
      "Moon in Taurus Lagna is exalted, so this sample can show emotional steadiness, better public warmth, and a calming presence in relationships.",
    placements: [
      { name: "Sun", sign: 2 },
      { name: "Moon", sign: 1 },
      { name: "Mars", sign: 3 },
      { name: "Mercury", sign: 4 },
      { name: "Jupiter", sign: 10 },
      { name: "Venus", sign: 0 },
      { name: "Saturn", sign: 9 },
      { name: "Rahu", sign: 5 },
      { name: "Ketu", sign: 11 },
    ],
  },
  {
    rowNo: 4,
    ascSign: 2,
    title: "Sample D1 (Lagna) - Gemini Rising",
    chartTheme: { type: "multi" },
    summary:
      "Rahu in Gemini Lagna can make the native bold, curious, and strategy-focused, often giving unconventional thinking in communication and relationship choices.",
    placements: [
      { name: "Sun", sign: 0 },
      { name: "Moon", sign: 4 },
      { name: "Mars", sign: 6 },
      { name: "Mercury", sign: 2 },
      { name: "Jupiter", sign: 8 },
      { name: "Venus", sign: 1 },
      { name: "Saturn", sign: 10 },
      { name: "Rahu", sign: 2 },
      { name: "Ketu", sign: 8 },
    ],
  },
  {
    rowNo: 5,
    ascSign: 3,
    title: "Sample D1 (Lagna) - Cancer Rising",
    chartTheme: { type: "solid", color: "#f3f4f6" },
    summary:
      "Jupiter in Cancer Lagna is exalted and protective, supporting wisdom, family values, and a more generous approach to commitment.",
    placements: [
      { name: "Sun", sign: 11 },
      { name: "Moon", sign: 3 },
      { name: "Mars", sign: 5 },
      { name: "Mercury", sign: 2 },
      { name: "Jupiter", sign: 3 },
      { name: "Venus", sign: 6 },
      { name: "Saturn", sign: 9 },
      { name: "Rahu", sign: 10 },
      { name: "Ketu", sign: 4 },
    ],
  },
  {
    rowNo: 6,
    ascSign: 4,
    title: "Sample D1 (Lagna) - Leo Rising (Simha)",
    chartTheme: { type: "warm" },
    summary:
      "No graha is exalted in Leo, but Sun in own sign in Lagna can still give confidence, visibility, and leadership in marriage decisions.",
    placements: [
      { name: "Sun", sign: 4 },
      { name: "Moon", sign: 1 },
      { name: "Mars", sign: 0 },
      { name: "Mercury", sign: 5 },
      { name: "Jupiter", sign: 7 },
      { name: "Venus", sign: 2 },
      { name: "Saturn", sign: 10 },
      { name: "Rahu", sign: 11 },
      { name: "Ketu", sign: 5 },
    ],
  },
  {
    rowNo: 7,
    ascSign: 5,
    title: "Sample D1 (Lagna) - Virgo Rising",
    chartTheme: { type: "solid", color: "#e6f4ea" },
    summary:
      "Mercury in Virgo Lagna is very strong, often giving analysis power, practical judgment, and clearer partner-selection logic.",
    placements: [
      { name: "Sun", sign: 3 },
      { name: "Moon", sign: 8 },
      { name: "Mars", sign: 1 },
      { name: "Mercury", sign: 5 },
      { name: "Jupiter", sign: 9 },
      { name: "Venus", sign: 6 },
      { name: "Saturn", sign: 4 },
      { name: "Rahu", sign: 2 },
      { name: "Ketu", sign: 8 },
    ],
  },
  {
    rowNo: 8,
    ascSign: 6,
    title: "Sample D1 (Lagna) - Libra Rising",
    chartTheme: { type: "solid", color: "#e8f0fe" },
    summary:
      "Venus in Libra Lagna can improve charm, social grace, and balance in long-term partnership expectations.",
    placements: [
      { name: "Sun", sign: 11 },
      { name: "Moon", sign: 3 },
      { name: "Mars", sign: 5 },
      { name: "Mercury", sign: 7 },
      { name: "Jupiter", sign: 2 },
      { name: "Venus", sign: 6 },
      { name: "Saturn", sign: 6 },
      { name: "Rahu", sign: 0 },
      { name: "Ketu", sign: 6 },
    ],
  },
  {
    rowNo: 9,
    ascSign: 7,
    title: "Sample D1 (Lagna) - Scorpio Rising",
    chartTheme: { type: "solid", color: "#fde8e8" },
    summary:
      "Mars in Scorpio Lagna gives intensity and resilience, which can help in handling deep emotional phases in relationships.",
    placements: [
      { name: "Sun", sign: 1 },
      { name: "Moon", sign: 4 },
      { name: "Mars", sign: 7 },
      { name: "Mercury", sign: 10 },
      { name: "Jupiter", sign: 3 },
      { name: "Venus", sign: 8 },
      { name: "Saturn", sign: 11 },
      { name: "Rahu", sign: 5 },
      { name: "Ketu", sign: 11 },
    ],
  },
  {
    rowNo: 10,
    ascSign: 8,
    title: "Sample D1 (Lagna) - Sagittarius Rising",
    chartTheme: { type: "solid", color: "#fef3c7" },
    summary:
      "Jupiter in Sagittarius Lagna supports ethics, faith, and long-view thinking, useful for stable marriage planning.",
    placements: [
      { name: "Sun", sign: 2 },
      { name: "Moon", sign: 6 },
      { name: "Mars", sign: 9 },
      { name: "Mercury", sign: 7 },
      { name: "Jupiter", sign: 8 },
      { name: "Venus", sign: 4 },
      { name: "Saturn", sign: 1 },
      { name: "Rahu", sign: 10 },
      { name: "Ketu", sign: 8 },
    ],
  },
  {
    rowNo: 11,
    ascSign: 9,
    title: "Sample D1 (Lagna) - Capricorn Rising",
    chartTheme: { type: "solid", color: "#e0efff" },
    summary:
      "Saturn in Capricorn Lagna can produce discipline and patience, helping the native build relationships on realistic foundations.",
    placements: [
      { name: "Sun", sign: 5 },
      { name: "Moon", sign: 0 },
      { name: "Mars", sign: 9 },
      { name: "Mercury", sign: 10 },
      { name: "Jupiter", sign: 11 },
      { name: "Venus", sign: 8 },
      { name: "Saturn", sign: 9 },
      { name: "Rahu", sign: 2 },
      { name: "Ketu", sign: 8 },
    ],
  },
  {
    rowNo: 12,
    ascSign: 10,
    title: "Sample D1 (Lagna) - Aquarius Rising",
    chartTheme: { type: "solid", color: "#dbeafe" },
    summary:
      "Saturn in Aquarius Lagna can make thinking future-oriented and principle-driven, often favoring mature relationship decisions.",
    placements: [
      { name: "Sun", sign: 4 },
      { name: "Moon", sign: 9 },
      { name: "Mars", sign: 1 },
      { name: "Mercury", sign: 11 },
      { name: "Jupiter", sign: 2 },
      { name: "Venus", sign: 6 },
      { name: "Saturn", sign: 10 },
      { name: "Rahu", sign: 3 },
      { name: "Ketu", sign: 9 },
    ],
  },
  {
    rowNo: 13,
    ascSign: 11,
    title: "Sample D1 (Lagna) - Pisces Rising",
    chartTheme: { type: "solid", color: "#fff3bf" },
    summary:
      "With Venus in Pisces (exaltation), this sample can show romantic depth, empathy, and idealism, but boundaries should stay clear.",
    placements: [
      { name: "Sun", sign: 0 },
      { name: "Moon", sign: 4 },
      { name: "Mars", sign: 6 },
      { name: "Mercury", sign: 10 },
      { name: "Jupiter", sign: 11 },
      { name: "Venus", sign: 11 },
      { name: "Saturn", sign: 8 },
      { name: "Rahu", sign: 2 },
      { name: "Ketu", sign: 8 },
    ],
  },
];

function normalizeDeg(value) {
  const out = value % 360;
  return out < 0 ? out + 360 : out;
}

function degToSign(value) {
  return Math.floor(normalizeDeg(value) / 30);
}

function julianDay(dateUtc) {
  const t = dateUtc.getTime() / 86400000;
  return t + 2440587.5;
}

function toRad(value) {
  return (value * Math.PI) / 180;
}

function toDeg(value) {
  return (value * 180) / Math.PI;
}

function normalizeRadSigned(value) {
  let out = value % (2 * Math.PI);
  if (out <= -Math.PI) out += 2 * Math.PI;
  if (out > Math.PI) out -= 2 * Math.PI;
  return out;
}

function keplerEccentricAnomaly(meanAnomalyDeg, eccentricity) {
  const m = toRad(meanAnomalyDeg);
  let e = m;
  for (let i = 0; i < 12; i += 1) {
    const delta = e - eccentricity * Math.sin(e) - m;
    e -= delta / (1 - eccentricity * Math.cos(e));
    if (Math.abs(delta) < 1e-9) {
      break;
    }
  }
  return e;
}

function orbitalToEcliptic({ N, i, w, a, e, M }) {
  const eAnomaly = keplerEccentricAnomaly(M, e);
  const xv = a * (Math.cos(eAnomaly) - e);
  const yv = a * (Math.sqrt(1 - e * e) * Math.sin(eAnomaly));

  const v = Math.atan2(yv, xv);
  const r = Math.sqrt(xv * xv + yv * yv);

  const xh = r * (Math.cos(toRad(N)) * Math.cos(v + toRad(w)) - Math.sin(toRad(N)) * Math.sin(v + toRad(w)) * Math.cos(toRad(i)));
  const yh = r * (Math.sin(toRad(N)) * Math.cos(v + toRad(w)) + Math.cos(toRad(N)) * Math.sin(v + toRad(w)) * Math.cos(toRad(i)));
  const zh = r * (Math.sin(v + toRad(w)) * Math.sin(toRad(i)));

  const lon = normalizeDeg(toDeg(Math.atan2(yh, xh)));
  return { lon, r, xh, yh, zh };
}

function lahiriAyanamsha(jd) {
  const yearsFromJ2000 = (jd - 2451545.0) / 365.2425;
  return 24.0 + 0.01397 * yearsFromJ2000;
}

function meanNodeLongitude(d) {
  return normalizeDeg(125.1228 - 0.0529538083 * d);
}

function tropicalPlanetLongitudes(jd) {
  const d = jd - 2451543.5;

  const sunOrbit = {
    N: 0,
    i: 0,
    w: 282.9404 + 0.0000470935 * d,
    a: 1,
    e: 0.016709 - 0.000000001151 * d,
    M: normalizeDeg(356.047 + 0.9856002585 * d),
  };

  const earthHelio = orbitalToEcliptic(sunOrbit);
  const sunLon = normalizeDeg(earthHelio.lon + 180);
  const xSun = earthHelio.r * Math.cos(toRad(sunLon));
  const ySun = earthHelio.r * Math.sin(toRad(sunLon));

  const planets = {
    Mercury: {
      N: 48.3313 + 0.0000324587 * d,
      i: 7.0047 + 0.00000005 * d,
      w: 29.1241 + 0.0000101444 * d,
      a: 0.387098,
      e: 0.205635 + 0.000000000559 * d,
      M: normalizeDeg(168.6562 + 4.0923344368 * d),
    },
    Venus: {
      N: 76.6799 + 0.000024659 * d,
      i: 3.3946 + 0.0000000275 * d,
      w: 54.891 + 0.0000138374 * d,
      a: 0.72333,
      e: 0.006773 - 0.000000001302 * d,
      M: normalizeDeg(48.0052 + 1.6021302244 * d),
    },
    Mars: {
      N: 49.5574 + 0.0000211081 * d,
      i: 1.8497 - 0.0000000178 * d,
      w: 286.5016 + 0.0000292961 * d,
      a: 1.523688,
      e: 0.093405 + 0.000000002516 * d,
      M: normalizeDeg(18.6021 + 0.5240207766 * d),
    },
    Jupiter: {
      N: 100.4542 + 0.0000276854 * d,
      i: 1.303 - 0.0000001557 * d,
      w: 273.8777 + 0.0000164505 * d,
      a: 5.20256,
      e: 0.048498 + 0.000000004469 * d,
      M: normalizeDeg(19.895 + 0.0830853001 * d),
    },
    Saturn: {
      N: 113.6634 + 0.000023898 * d,
      i: 2.4886 - 0.0000001081 * d,
      w: 339.3939 + 0.0000297661 * d,
      a: 9.55475,
      e: 0.055546 - 0.000000009499 * d,
      M: normalizeDeg(316.967 + 0.0334442282 * d),
    },
  };

  const longitudes = { Sun: sunLon };

  Object.entries(planets).forEach(([name, orbit]) => {
    const helio = orbitalToEcliptic(orbit);
    const xg = helio.xh + xSun;
    const yg = helio.yh + ySun;
    longitudes[name] = normalizeDeg(toDeg(Math.atan2(yg, xg)));
  });

  const moonOrbit = {
    N: 125.1228 - 0.0529538083 * d,
    i: 5.1454,
    w: 318.0634 + 0.1643573223 * d,
    a: 60.2666,
    e: 0.0549,
    M: normalizeDeg(115.3654 + 13.0649929509 * d),
  };
  const moon = orbitalToEcliptic(moonOrbit);
  const moonMeanLongitude = normalizeDeg(moonOrbit.N + moonOrbit.w + moonOrbit.M);
  const moonSolarLongitude = sunLon;
  const moonElongation = normalizeDeg(moonMeanLongitude - moonSolarLongitude);
  const moonLongitude = normalizeDeg(
    moonMeanLongitude +
      6.289 * Math.sin(toRad(moonOrbit.M)) +
      1.274 * Math.sin(toRad(2 * moonElongation - moonOrbit.M)) +
      0.658 * Math.sin(toRad(2 * moonElongation)) +
      0.214 * Math.sin(toRad(2 * moonOrbit.M)) +
      0.11 * Math.sin(toRad(moonElongation)) -
      0.186 * Math.sin(toRad(normalizeDeg(356.047 + 0.9856002585 * d))) -
      0.059 * Math.sin(toRad(2 * moonElongation - 2 * moonOrbit.M)) -
      0.057 * Math.sin(toRad(2 * moonElongation - moonOrbit.M - normalizeDeg(356.047 + 0.9856002585 * d))) +
      0.053 * Math.sin(toRad(2 * moonElongation + moonOrbit.M)) +
      0.046 * Math.sin(toRad(2 * moonElongation - normalizeDeg(356.047 + 0.9856002585 * d)))
  );
  longitudes.Moon = moonLongitude || moon.lon;

  const rahu = meanNodeLongitude(d);
  longitudes.Rahu = rahu;
  longitudes.Ketu = normalizeDeg(rahu + 180);

  return longitudes;
}

function ascendantLongitude(jd, latitudeDeg, longitudeDeg) {
  const t = (jd - 2451545.0) / 36525;
  const gmst = normalizeDeg(
    280.46061837 +
      360.98564736629 * (jd - 2451545.0) +
      0.000387933 * t * t -
      (t * t * t) / 38710000
  );
  const lst = normalizeDeg(gmst + longitudeDeg);
  const epsilon = 23.439291 - 0.0130042 * t;
  const lstRad = toRad(lst);
  const phi = toRad(latitudeDeg);
  const eps = toRad(epsilon);

  const altitudeAtLambda = (lambdaRad) => {
    const sinDec = Math.sin(eps) * Math.sin(lambdaRad);
    const dec = Math.asin(sinDec);
    const ra = Math.atan2(Math.sin(lambdaRad) * Math.cos(eps), Math.cos(lambdaRad));
    const hourAngle = normalizeRadSigned(lstRad - ra);

    const sinAlt =
      Math.sin(phi) * Math.sin(dec) +
      Math.cos(phi) * Math.cos(dec) * Math.cos(hourAngle);

    return {
      alt: Math.asin(sinAlt),
      hourAngle,
    };
  };

  const roots = [];
  let prevLambda = 0;
  let prev = altitudeAtLambda(prevLambda);

  for (let deg = 1; deg <= 360; deg += 1) {
    const currLambda = toRad(deg);
    const curr = altitudeAtLambda(currLambda);

    if (prev.alt === 0 || curr.alt === 0 || prev.alt * curr.alt < 0) {
      let lo = prevLambda;
      let hi = currLambda;
      let loAlt = prev.alt;

      for (let i = 0; i < 26; i += 1) {
        const mid = (lo + hi) / 2;
        const midAlt = altitudeAtLambda(mid).alt;
        if (Math.abs(midAlt) < 1e-12) {
          lo = mid;
          hi = mid;
          break;
        }
        if (loAlt * midAlt <= 0) {
          hi = mid;
        } else {
          lo = mid;
          loAlt = midAlt;
        }
      }

      const root = (lo + hi) / 2;
      const rootData = altitudeAtLambda(root);
      roots.push({ lambda: root, hourAngle: rootData.hourAngle });
    }

    prevLambda = currLambda;
    prev = curr;
  }

  const rising = roots.find((candidate) => candidate.hourAngle < 0);
  if (rising) {
    return normalizeDeg(toDeg(rising.lambda));
  }

  // Fallback to analytic form if root selection ever fails.
  const theta = toRad(lst);
  const lambda = Math.atan2(
    -Math.cos(theta),
    Math.sin(theta) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)
  );
  return normalizeDeg(toDeg(lambda));
}

function getTimeZoneOffsetMinutes(dateUtcGuess, timeZone) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    hour12: false,
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const parts = dtf.formatToParts(dateUtcGuess);
  const data = {};
  parts.forEach((part) => {
    if (part.type !== "literal") {
      data[part.type] = part.value;
    }
  });

  const asUtc = Date.UTC(
    Number(data.year),
    Number(data.month) - 1,
    Number(data.day),
    Number(data.hour),
    Number(data.minute),
    Number(data.second)
  );

  return Math.round((asUtc - dateUtcGuess.getTime()) / 60000);
}

function localDateTimeToUtc(dateStr, timeStr, timeZone) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);

  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const offsetMins = getTimeZoneOffsetMinutes(utcGuess, timeZone);
  return new Date(Date.UTC(year, month - 1, day, hour, minute, 0) - offsetMins * 60000);
}

async function geocodePlace(place) {
  const endpoint = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`;
  const response = await fetch(endpoint, {
    headers: {
      "Accept-Language": "en",
    },
  });
  if (!response.ok) {
    throw new Error("Could not fetch location details.");
  }
  const data = await response.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("Birth place not found. Try a more specific city, state, country.");
  }
  return {
    lat: Number(data[0].lat),
    lon: Number(data[0].lon),
    displayName: data[0].display_name,
  };
}

async function fetchTimeZone(lat, lon) {
  const endpoint = `https://timeapi.io/api/TimeZone/coordinate?latitude=${lat}&longitude=${lon}`;
  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error("Could not resolve timezone from place.");
  }
  const data = await response.json();
  if (!data || !data.timeZone) {
    throw new Error("Timezone lookup failed for this place.");
  }
  return data.timeZone;
}

const HORIZONS_TARGETS = {
  Sun: "10",
  Moon: "301",
  Mercury: "199",
  Venus: "299",
  Mars: "499",
  Jupiter: "599",
  Saturn: "699",
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com";

async function fetchBackendPlanetLongitudes(utcDate) {
  const endpoint = `${API_BASE}/api/astro/planet-longitudes?utc=${encodeURIComponent(utcDate.toISOString())}`;
  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(`Backend ephemeris request failed (${response.status}).`);
  }
  const data = await response.json();
  if (!data?.ok || !data?.longitudes) {
    throw new Error("Backend ephemeris response was invalid.");
  }
  return data.longitudes;
}

async function fetchExactPlanetLongitudes(utcDate, jd) {
  const fallbackLongitudes = tropicalPlanetLongitudes(jd);
  try {
    const backendLongitudes = await fetchBackendPlanetLongitudes(utcDate);
    const mergedPlanets = Object.fromEntries(
      Object.keys(HORIZONS_TARGETS).map((name) => [name, backendLongitudes[name] ?? fallbackLongitudes[name]])
    );

    return {
      ...mergedPlanets,
      Rahu: fallbackLongitudes.Rahu,
      Ketu: fallbackLongitudes.Ketu,
    };
  } catch (err) {
    console.error("Backend ephemeris failed, falling back to approximation", {
      message: err?.message,
    });
    return fallbackLongitudes;
  }
}

async function computeSiderealD1({ utcDate, latitude, longitude }) {
  const jd = julianDay(utcDate);
  const ayan = lahiriAyanamsha(jd);

  const tropical = await fetchExactPlanetLongitudes(utcDate, jd);
  const ascTropical = ascendantLongitude(jd, latitude, longitude);

  const ascSidereal = normalizeDeg(ascTropical - ayan);
  const ascSign = degToSign(ascSidereal);

  const placements = Object.entries(tropical).map(([name, lon]) => ({
    name,
    sign: degToSign(normalizeDeg(lon - ayan)),
    longitude: normalizeDeg(lon - ayan),
  }));

  placements.sort((a, b) => a.longitude - b.longitude || a.name.localeCompare(b.name));

  return {
    ascSign,
    placements,
    ayanamsha: ayan,
  };
}

function buildHousePlanetMap(ascSign, placements) {
  const houseMap = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
    7: [],
    8: [],
    9: [],
    10: [],
    11: [],
    12: [],
  };

  placements.forEach((planet) => {
    const house = ((planet.sign - ascSign + 12) % 12) + 1;
    houseMap[house].push(planet);
  });

  Object.values(houseMap).forEach((housePlacements) => {
    housePlacements.sort((a, b) => a.longitude - b.longitude || a.name.localeCompare(b.name));
  });

  return houseMap;
}

function getMoonHouse(ascSign, placements) {
  const moonPlacement = placements.find((planet) => planet.name === "Moon");
  if (!moonPlacement) {
    return null;
  }
  return ((moonPlacement.sign - ascSign + 12) % 12) + 1;
}

function getMoonSignName(placements) {
  const moonPlacement = placements.find((planet) => planet.name === "Moon");
  if (!moonPlacement) {
    return null;
  }
  return SIGNS[moonPlacement.sign] || null;
}

function DiamondChart({ title, ascSign, placements, numberMode = "house", chartTheme = { type: "solid", color: "#ffffff" } }) {
  const houseMap = useMemo(() => buildHousePlanetMap(ascSign, placements), [ascSign, placements]);
  const houseLayout = {
    1: { x: 160, y: 88 },
    2: { x: 86, y: 28 },
    3: { x: 34, y: 94 },
    4: { x: 88, y: 160 },
    5: { x: 34, y: 232 },
    6: { x: 92, y: 298 },
    7: { x: 160, y: 250 },
    8: { x: 228, y: 298 },
    9: { x: 286, y: 232 },
    10: { x: 232, y: 160 },
    11: { x: 286, y: 94 },
    12: { x: 234, y: 28 },
  };

  const houseCells = Array.from({ length: 12 }, (_, i) => i + 1).map((houseNo) => {
    const planets = houseMap[houseNo] || [];
    const planetText = planets.length > 0 ? planets.map((planet) => SHORT_PLANETS[planet.name] || planet.name).join(" ") : "";
    const boxNumber =
      numberMode === "asc-sign"
        ? ((ascSign + houseNo - 1) % 12) + 1
        : houseNo;
    const pos = houseLayout[houseNo];
    const isBottomRow = houseNo === 5 || houseNo === 6 || houseNo === 7 || houseNo === 8 || houseNo === 9;
    const isBottomCorner = houseNo === 6 || houseNo === 8;
    const planetY = isBottomCorner ? pos.y + 8 : isBottomRow ? pos.y + 12 : pos.y + 16;
    const houseY = isBottomCorner ? pos.y - 12 : isBottomRow ? pos.y - 2 : pos.y;
    const planetFontSize = isBottomCorner ? 8 : 9;

    return {
      houseNo,
      boxNumber,
      planetText,
      x: pos.x,
      houseY,
      planetY,
      planetFontSize,
    };
  });

  const chartImageSrc = useMemo(() => {
    const baseColor = chartTheme?.color || "#ffffff";
    const defs =
      chartTheme?.type === "multi"
        ? `<defs><linearGradient id="chartGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fde68a"/><stop offset="33%" stop-color="#bfdbfe"/><stop offset="66%" stop-color="#fecaca"/><stop offset="100%" stop-color="#dcfce7"/></linearGradient></defs>`
        : chartTheme?.type === "warm"
          ? `<defs><linearGradient id="chartGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fee2e2"/><stop offset="55%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#fed7aa"/></linearGradient></defs>`
          : "";

    const fill = chartTheme?.type === "multi" || chartTheme?.type === "warm" ? "url(#chartGrad)" : baseColor;

    const textNodes = houseCells
      .map(
        (cell) =>
          `<text x="${cell.x}" y="${cell.houseY}" text-anchor="middle" dominant-baseline="middle" font-size="16" font-weight="700" fill="#0f172a">${cell.boxNumber}</text>` +
          `<text x="${cell.x}" y="${cell.planetY}" text-anchor="middle" dominant-baseline="middle" font-size="${cell.planetFontSize}" font-weight="700" fill="#334155">${cell.planetText}</text>`
      )
      .join("");

    const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" role="img" aria-label="D1 Lagna chart">${defs}<rect x="10" y="10" width="300" height="300" fill="${fill}" stroke="#111111" stroke-width="2"/><line x1="10" y1="10" x2="310" y2="310" stroke="#111111" stroke-width="2"/><line x1="310" y1="10" x2="10" y2="310" stroke="#111111" stroke-width="2"/><line x1="160" y1="10" x2="10" y2="160" stroke="#111111" stroke-width="2"/><line x1="160" y1="10" x2="310" y2="160" stroke="#111111" stroke-width="2"/><line x1="10" y1="160" x2="160" y2="310" stroke="#111111" stroke-width="2"/><line x1="310" y1="160" x2="160" y2="310" stroke="#111111" stroke-width="2"/>${textNodes}</svg>`;

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  }, [chartTheme, houseCells]);

  return (
    <div style={{ width: "100%" }}>
      <h3 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 18 }}>{title}</h3>
      <p style={{ margin: "0 0 12px", color: "#334155", fontSize: 13, lineHeight: 1.55 }}>
        Lagna number: <strong>{ascSign + 1}</strong> | simple North-Indian rectangular 12-house layout.
      </p>
      <div
        style={{
          margin: "0 auto",
          width: "min(96vw, 360px)",
          border: "2px solid #111111",
          borderRadius: 6,
          overflow: "hidden",
          background: "#ffffff",
        }}
      >
        <img
          src={chartImageSrc}
          alt={title || "D1 Lagna chart"}
          width={320}
          height={320}
          style={{ width: "100%", height: "auto", display: "block" }}
        />
      </div>
    </div>
  );
}

export default function D1LagnaChartClient() {
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [manualTz, setManualTz] = useState("Asia/Kolkata");
  const [moonComment, setMoonComment] = useState("");
  const [moonCommentEmail, setMoonCommentEmail] = useState("");
  const [moonCommentFeed, setMoonCommentFeed] = useState([]);
  const [replyDraftByCommentId, setReplyDraftByCommentId] = useState({});
  const [replyOpenByCommentId, setReplyOpenByCommentId] = useState({});
  const [replyTargetByCommentId, setReplyTargetByCommentId] = useState({});
  const [moonCommentSubmitting, setMoonCommentSubmitting] = useState(false);
  const [moonCommentLoading, setMoonCommentLoading] = useState(false);
  const [moonCommentStatus, setMoonCommentStatus] = useState("");
  const [moonCommentError, setMoonCommentError] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  function formatRelativeTime(isoString) {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h`;
    const diffDay = Math.floor(diffHr / 24);
    return `${diffDay}d`;
  }

  function mapServerComment(item) {
    return {
      id: item.id,
      text: item.text,
      email: item.email || "Anonymous",
      createdAt: item.createdAt,
      moonTag: item.moonTag || "",
      likes: Number(item.likes || 0),
      likedByMe: false,
      replies: Array.isArray(item.replies)
        ? item.replies.map((reply) => ({
            id: reply.id,
            author: reply.author || "Anonymous",
            text: reply.text,
            createdAt: reply.createdAt,
            likes: Number(reply.likes || 0),
            likedByMe: false,
          }))
        : [],
    };
  }

  async function handleShareClick() {
    const shareUrl = D1_SAMPLE_SHARE_ABSOLUTE_URL;
    const shareTitle = "D1 Lagna Chart Basics: Ascendant, Houses and Moon Meaning";
    const shareText =
      "Sample D1 (Lagna) chart with a full HomeRow explanation and chart preview.";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        setShareStatus("Share dialog opened.");
        return;
      } catch (_err) {
        // Fall back to clipboard copy below.
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareTitle} ${shareUrl}`);
      setShareStatus("Share link copied.");
    } catch (_err) {
      setShareStatus("Unable to share automatically. Copy the link manually.");
    }
  }

  useEffect(() => {
    let active = true;
    async function loadComments() {
      setMoonCommentLoading(true);
      try {
        const response = await fetch(`${API_BASE}/api/d1-moon-comment?limit=100`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          return;
        }
        if (!active) {
          return;
        }
        const serverComments = Array.isArray(data?.comments) ? data.comments.map(mapServerComment) : [];
        setMoonCommentFeed(serverComments);
      } catch (_err) {
        // Keep UI usable even if comment feed fetch fails.
      } finally {
        if (active) {
          setMoonCommentLoading(false);
        }
      }
    }

    loadComments();
    return () => {
      active = false;
    };
  }, []);

  function appendCommentToFeed(commentText) {
    const moonHouse = result ? getMoonHouse(result.ascSign, result.placements) : null;
    const moonSign = result ? getMoonSignName(result.placements) : null;
    const moonTag = [moonSign, moonHouse ? `House ${moonHouse}` : null].filter(Boolean).join(" • ");

    const commentItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      text: commentText,
      email: moonCommentEmail.trim() || "Anonymous",
      createdAt: new Date().toISOString(),
      moonTag,
      likes: 0,
      likedByMe: false,
      replies: [],
    };

    setMoonCommentFeed((prev) => [commentItem, ...prev]);
  }

  function handleCommentLike(commentId) {
    const target = moonCommentFeed.find((item) => item.id === commentId);
    if (!target) {
      return;
    }
    const nextLiked = !target.likedByMe;

    fetch(`${API_BASE}/api/d1-moon-comment/${commentId}/like`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ liked: nextLiked }),
    })
      .then((response) => response.json().then((data) => ({ ok: response.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          return;
        }
        setMoonCommentFeed((prev) =>
          prev.map((item) =>
            item.id === commentId
              ? {
                  ...item,
                  likedByMe: nextLiked,
                  likes: Number(data?.likes ?? item.likes),
                }
              : item
          )
        );
      })
      .catch(() => {
        // Ignore failures to keep interaction non-blocking.
      });
  }

  function handleReplyToggle(commentId) {
    setReplyOpenByCommentId((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  }

  function handleReplyStart(commentId, targetName = "") {
    setReplyOpenByCommentId((prev) => ({
      ...prev,
      [commentId]: true,
    }));
    setReplyTargetByCommentId((prev) => ({
      ...prev,
      [commentId]: targetName,
    }));
    if (targetName) {
      setReplyDraftByCommentId((prev) => {
        if (String(prev[commentId] || "").trim()) return prev;
        return {
          ...prev,
          [commentId]: `@${targetName} `,
        };
      });
    }
  }

  function handleReplyCancel(commentId) {
    setReplyOpenByCommentId((prev) => ({
      ...prev,
      [commentId]: false,
    }));
    setReplyTargetByCommentId((prev) => ({
      ...prev,
      [commentId]: "",
    }));
    setReplyDraftByCommentId((prev) => ({
      ...prev,
      [commentId]: "",
    }));
  }

  function handleReplyChange(commentId, value) {
    setReplyDraftByCommentId((prev) => ({
      ...prev,
      [commentId]: value,
    }));
  }

  function handleReplySubmit(commentId) {
    const replyText = String(replyDraftByCommentId[commentId] || "").trim();
    if (replyText.length < 2) {
      return;
    }

    fetch(`${API_BASE}/api/d1-moon-comment/${commentId}/replies`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: replyText,
        author: "You",
      }),
    })
      .then((response) => response.json().then((data) => ({ ok: response.ok, data })))
      .then(({ ok, data }) => {
        if (!ok || !data?.reply) {
          return;
        }

        const createdReply = {
          id: data.reply.id,
          author: data.reply.author || "You",
          text: data.reply.text,
          createdAt: data.reply.createdAt,
          likes: Number(data.reply.likes || 0),
          likedByMe: false,
        };

        setMoonCommentFeed((prev) =>
          prev.map((item) =>
            item.id === commentId
              ? {
                  ...item,
                  replies: [...item.replies, createdReply],
                }
              : item
          )
        );

        setReplyDraftByCommentId((prev) => ({
          ...prev,
          [commentId]: "",
        }));
        setReplyTargetByCommentId((prev) => ({
          ...prev,
          [commentId]: "",
        }));
      })
      .catch(() => {
        // Ignore failures; user can retry.
      });
  }

  function handleReplyLike(commentId, replyId) {
    const comment = moonCommentFeed.find((item) => item.id === commentId);
    const reply = comment?.replies?.find((entry) => entry.id === replyId);
    if (!comment || !reply) {
      return;
    }

    const nextLiked = !reply.likedByMe;

    fetch(`${API_BASE}/api/d1-moon-comment/${commentId}/replies/${replyId}/like`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ liked: nextLiked }),
    })
      .then((response) => response.json().then((data) => ({ ok: response.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          return;
        }

        setMoonCommentFeed((prev) =>
          prev.map((item) => {
            if (item.id !== commentId) {
              return item;
            }
            return {
              ...item,
              replies: item.replies.map((entry) =>
                entry.id === replyId
                  ? {
                      ...entry,
                      likedByMe: nextLiked,
                      likes: Number(data?.likes ?? entry.likes),
                    }
                  : entry
              ),
            };
          })
        );
      })
      .catch(() => {
        // Ignore failures to keep interaction non-blocking.
      });
  }

  async function handleGenerate(event) {
    event.preventDefault();
    setError("");
    setStatus("Calculating D1 (sidereal Lahiri) from your birth details...");

    if (!birthDate || !birthTime || !birthPlace.trim()) {
      setError("Please provide birth date, birth time, and birth place.");
      setStatus("");
      return;
    }

    try {
      const loc = await geocodePlace(birthPlace.trim());

      let timeZone = "";
      try {
        timeZone = await fetchTimeZone(loc.lat, loc.lon);
      } catch (_tzErr) {
        if (manualTz.trim()) {
          timeZone = manualTz.trim();
        } else {
          throw new Error("Timezone lookup failed and no manual timezone was provided.");
        }
      }

      const utcDate = localDateTimeToUtc(birthDate, birthTime, timeZone);
      const d1 = await computeSiderealD1({
        utcDate,
        latitude: loc.lat,
        longitude: loc.lon,
      });

      setResult({
        ascSign: d1.ascSign,
        placements: d1.placements,
        title: "Your Generated D1 (Lagna) Chart",
        ayanamsha: d1.ayanamsha,
        meta: {
          place: loc.displayName,
          tz: timeZone,
          utc: utcDate.toISOString(),
        },
      });
      setStatus("D1 chart generated.");
    } catch (err) {
      setError(err?.message || "Could not generate chart. Please check details and retry.");
      setStatus("");
    }
  }

  async function handleMoonCommentSubmit(event) {
    event.preventDefault();

    const comment = moonComment.trim();
    if (!comment) {
      setMoonCommentError("Please write a comment before sending.");
      return;
    }
    if (comment.length < 10) {
      setMoonCommentError("Please add a little more detail (10+ characters).");
      return;
    }

    setMoonCommentError("");
    setMoonCommentStatus("");
    setMoonCommentSubmitting(true);

    try {
      const response = await fetch(`${API_BASE}/api/d1-moon-comment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          comment,
          moonHouse: result ? getMoonHouse(result.ascSign, result.placements) : null,
          moonSign: result ? getMoonSignName(result.placements) : null,
          ascSign: result ? result.ascSign + 1 : null,
          birthDate: birthDate || null,
          birthTime: birthTime || null,
          birthPlace: birthPlace || null,
          email: moonCommentEmail.trim() || undefined,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMoonCommentError(data?.message || "Unable to send your comment right now.");
        return;
      }

      if (data?.comment) {
        setMoonCommentFeed((prev) => [mapServerComment(data.comment), ...prev]);
      } else {
        appendCommentToFeed(comment);
      }
      setMoonCommentStatus(data?.message || "Thanks! Your comment was sent.");
      setMoonComment("");
      setMoonCommentEmail("");
    } catch (err) {
      setMoonCommentError("Network issue prevented sending your comment. Please try again.");
    } finally {
      setMoonCommentSubmitting(false);
    }
  }

  return (
    <div style={{ width: "100%", maxWidth: 1140, margin: "0 auto", padding: "16px 14px 32px" }}>
      <HomeRow
        leftColWidth={360}
        minHeight={380}
        label="D1 (LAGNA) SAMPLE"
        leftContent={
          <DiamondChart
            title={DEFAULT_D1.title}
            ascSign={DEFAULT_D1.ascSign}
            placements={DEFAULT_D1.placements}
            chartTheme={DEFAULT_D1.chartTheme}
          />
        }
      >
        <UniversalShareBar
          mode="inline"
          shareChoices={[D1_PAGE_SHARE_KEY]}
          shareImages={buildPageShareImages(D1_SAMPLE_SHARE_TITLE, D1_SAMPLE_SHARE_DESCRIPTION)}
          shareBaseUrl={D1_PAGE_URL}
        />
        <h1 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 28, lineHeight: 1.2 }}>
          D1 Lagna Chart Basics: Ascendant, Houses and Moon Meaning
        </h1>
        <p style={{ margin: "0 0 12px", color: "#1f2937", fontSize: 15, lineHeight: 1.7, fontWeight: 600 }}>
          Vedic marriage prediction for women who truly deserve more out of life. 15+ years, 5,000+ chart readings,
          <a href="https://aheadterra.com/d1-lagna-chart" style={{ color: "#1d4ed8", marginLeft: 4 }}>D1 (Lagna)</a>
          <span> / </span>
          <a href="https://aheadterra.com/d1-rashi-chart" style={{ color: "#1d4ed8" }}>D1 (Chandra)</a>
          <span> / </span>
          <a href="https://aheadterra.com/d9-navamsa-chart" style={{ color: "#1d4ed8" }}>D9 (Navamsa)</a>
          <span> specialized analysis, </span>
          <a href="/bphs-vedic-marriage-prediction" style={{ color: "#1d4ed8", fontWeight: 800 }}>BPHS</a>
          <span> based guidance.</span>
        </p>
        <p style={{ margin: "0 0 12px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
          Brihat Parashara Hora Shastra (BPHS) based guidance is now available as a dedicated page.
          <a href="/bphs-vedic-marriage-prediction" style={{ color: "#1d4ed8", fontWeight: 800, marginLeft: 6 }}>
            Read BPHS Vedic Marriage Prediction
          </a>
        </p>
        <div style={{ margin: "0 0 12px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
          <p style={{ margin: "0 0 8px" }}>
            The ascendant (Lagna) is very important because it is the sign rising in the east at birth.
          </p>
          <p style={{ margin: "0 0 6px", fontWeight: 800, color: "#0f172a" }}>
            1. The Sun does not actually move
          </p>
          <p style={{ margin: "0 0 8px" }}>
            When we look at the sky, the Sun appears to move from east to west. In reality, this appearance is due to the Earth spinning.
            It is similar to sitting in a moving car and seeing trees appear to move.
          </p>
          <p style={{ margin: "0 0 6px", fontWeight: 800, color: "#0f172a" }}>
            2. What is the Ascendant?
          </p>
          <p style={{ margin: "0 0 6px" }}>
            Because Earth keeps rotating, different zodiac signs keep rising on the eastern horizon.
          </p>
          <ul style={{ margin: "0 0 8px 18px", padding: 0 }}>
            <li style={{ marginBottom: 4 }}>
              The exact sign rising at your birth time is your <strong>Ascendant</strong>.
            </li>
            <li>
              A new sign typically rises about every <strong>2 hours</strong>.
            </li>
          </ul>
          <p style={{ margin: "0 0 8px" }}>
            Astronomy explains how planets move; astrology explains what results they give.
          </p>
          <p style={{ margin: "0 0 6px", fontWeight: 800, color: "#0f172a" }}>
            3. Planets move at different speeds
          </p>
          <p style={{ margin: "0 0 6px" }}>
            While the Sun appears to move because of Earth rotation, other planets do move in space at different rates.
          </p>
          <ul style={{ margin: "0 0 8px 18px", padding: 0 }}>
            <li style={{ marginBottom: 4 }}>
              <strong>Moon</strong> is the fastest among the graha in daily movement.
            </li>
            <li>
              <strong>Saturn</strong> is the slowest in daily movement.
            </li>
          </ul>
          <p style={{ margin: "0 0 8px" }}>
            Because graha move at different speeds, their angular distances keep changing. These changing relationships are called
            <strong> aspects</strong>, and they are very important in astrology.
          </p>
          <p style={{ margin: "0 0 6px", fontWeight: 800, color: "#0f172a" }}>
            4. What Sage Parashara conveys in Shloka 7
          </p>
          <p style={{ margin: "0 0 8px" }}>
            Source note: <strong>Brihat Parashara Hora Shastra (BPHS)</strong>, Chapter 3 (Graha Guna Svarupa Adhyaya),
            with English translation and commentary by <strong>R. Santhanam</strong>.
          </p>
          <p style={{ margin: "0 0 6px", color: "#0f172a", fontWeight: 700 }}>
            Shloka 7
          </p>
          <p style={{ margin: "0 0 8px", color: "#1f2937" }}>
            संज्ञा नक्षत्रवृन्दानां ज्ञेयाः सामान्यशास्त्रतः। एतच्छास्त्रानुसारेण राशिखेटफलं ब्रुवे॥ ७॥
          </p>
          <p style={{ margin: "0 0 8px" }}>
            <strong>Simple meaning:</strong> The names and technical details of nakshatra groups are to be learned from general
            shastras. In this text, Parashara will explain the results (phala) of rashis and grahas.
          </p>
          <p style={{ margin: "0 0 8px" }}>
            <strong>Interpretation for this section:</strong> Parashara separates two domains to avoid confusion.
          </p>
          <ul style={{ margin: "0 0 8px 18px", padding: 0 }}>
            <li style={{ marginBottom: 4 }}>
              <strong>General shastras:</strong> astronomical and technical topics such as stellar groupings, motions, and
              calculation frameworks.
            </li>
            <li>
              <strong>BPHS focus here:</strong> phalita jyotisha, meaning the interpretive and predictive effects of signs and
              planets in real life.
            </li>
          </ul>
          <p style={{ margin: "0 0 8px" }}>
            R. Santhanam explains that the phrase <strong>samanya-shastratah</strong> points to standard authoritative works for
            detailed astronomy; BPHS in this chapter stays centered on astrological results.
          </p>
          <p style={{ margin: 0 }}>
            Practical takeaway: use astronomy texts for technical computation, and use this BPHS framework for chart interpretation,
            especially when judging rashi-graha effects in D1 reading.
          </p>
        </div>
        <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
          D1 (Lagna) chart is the main birth chart used to judge temperament, life direction, marriage promise,
          and the basic strength of relationship houses. The sample chart stays visible here in a familiar HomeRow block.
        </p>
        <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
          House numbers are shown in the standard simple North-Indian template, and each house displays its sign and
          any graha currently placed there.
        </p>
        <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
          In this Aries rising sample, Moon in the 2nd house can give a strong face and voice. The 7th from the 2nd house is the 8th house,
          so the partner may show 8th-house traits like privacy or secrecy. Now generate your chart and check where your Moon is.
          Comment here or message me to know more.
        </p>
        <a
          href={D1_SAMPLE_SHARE_URL}
          style={{
            display: "inline-block",
            margin: "0 0 12px",
            color: "#1d4ed8",
            fontSize: 14,
            fontWeight: 800,
            textDecoration: "underline",
          }}
        >
          Read more here
        </a>
        <button
          type="button"
          onClick={handleShareClick}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 0 12px 10px",
            border: "1px solid #0f766e",
            borderRadius: 8,
            background: "linear-gradient(90deg, #0f766e 0%, #14b8a6 100%)",
            color: "#fff",
            fontSize: 14,
            fontWeight: 800,
            padding: "7px 12px",
            cursor: "pointer",
          }}
        >
          Share
        </button>
        {shareStatus ? <span style={{ display: "inline-block", marginBottom: 12, color: "#0f766e", fontSize: 12, fontWeight: 700 }}>{shareStatus}</span> : null}
        <form onSubmit={handleMoonCommentSubmit} style={{ display: "grid", gap: 10, marginTop: 8 }}>
          <label style={{ display: "grid", gap: 6, color: "#1f2937", fontSize: 13, fontWeight: 700 }}>
            Add your comment
            <textarea
              value={moonComment}
              onChange={(e) => setMoonComment(e.target.value)}
              rows={4}
              placeholder="Tell me your Moon house/sign, or ask a question about your chart..."
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: 10,
                padding: "10px 12px",
                fontSize: 14,
                resize: "vertical",
                minHeight: 96,
              }}
            />
          </label>
          <label style={{ display: "grid", gap: 6, color: "#1f2937", fontSize: 13, fontWeight: 700 }}>
            Your email (optional)
            <input
              type="email"
              value={moonCommentEmail}
              onChange={(e) => setMoonCommentEmail(e.target.value)}
              placeholder="example@email.com"
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: 10,
                padding: "10px 12px",
                fontSize: 14,
              }}
            />
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button
              type="submit"
              disabled={moonCommentSubmitting}
              style={{
                border: "1px solid #1d4ed8",
                borderRadius: 8,
                background: "linear-gradient(90deg, #1d4ed8 0%, #2563eb 100%)",
                color: "#fff",
                fontWeight: 800,
                fontSize: 13,
                padding: "8px 12px",
                cursor: moonCommentSubmitting ? "not-allowed" : "pointer",
                opacity: moonCommentSubmitting ? 0.7 : 1,
              }}
            >
              {moonCommentSubmitting ? "Sending..." : "Send Comment"}
            </button>
            {moonCommentStatus ? <span style={{ color: "#0f766e", fontSize: 12, fontWeight: 700 }}>{moonCommentStatus}</span> : null}
            {moonCommentError ? <span style={{ color: "#b91c1c", fontSize: 12, fontWeight: 700 }}>{moonCommentError}</span> : null}
          </div>
        </form>
        <div style={{ marginTop: 14, borderTop: "1px solid #dbe4ee", paddingTop: 12 }}>
          <h3 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 17, lineHeight: 1.25 }}>Comments</h3>
          {moonCommentLoading ? (
            <p style={{ margin: "0 0 8px", color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>Loading comments...</p>
          ) : null}
          {moonCommentFeed.length === 0 ? (
            <p style={{ margin: 0, color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>
              No comments yet. Be the first to share your Moon observation.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {moonCommentFeed.map((item) => (
                <div key={item.id} style={{ border: "1px solid #dbe4ee", borderRadius: 12, padding: "12px", background: "#ffffff" }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: "50%",
                        background: "#dbeafe",
                        color: "#1e3a8a",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: 12,
                        flexShrink: 0,
                      }}
                    >
                      {String(item.email || "U").trim().charAt(0).toUpperCase() || "U"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: "0 0 2px", color: "#0f172a", fontSize: 13, fontWeight: 800 }}>{item.email}</p>
                      <p style={{ margin: "0 0 8px", color: "#64748b", fontSize: 12, lineHeight: 1.4 }}>
                        {formatRelativeTime(item.createdAt)}
                        {item.moonTag ? ` • ${item.moonTag}` : ""}
                      </p>
                      <p style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 14, lineHeight: 1.65 }}>{item.text}</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <button
                      type="button"
                      onClick={() => handleCommentLike(item.id)}
                      style={{
                        border: "1px solid #cbd5e1",
                        borderRadius: 8,
                        background: item.likedByMe ? "#e0e7ff" : "#f8fafc",
                        color: "#1e3a8a",
                        fontWeight: 700,
                        fontSize: 12,
                        padding: "5px 10px",
                        cursor: "pointer",
                      }}
                    >
                      {item.likedByMe ? "Liked" : "Like"} ({item.likes})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReplyStart(item.id, item.email || "Anonymous")}
                      style={{
                        border: "1px solid #cbd5e1",
                        borderRadius: 8,
                        background: "#f8fafc",
                        color: "#1e3a8a",
                        fontWeight: 700,
                        fontSize: 12,
                        padding: "5px 10px",
                        cursor: "pointer",
                      }}
                    >
                      Reply ({item.replies.length})
                    </button>
                  </div>

                  {replyOpenByCommentId[item.id] ? (
                    <div style={{ marginTop: 10, marginLeft: 40, display: "grid", gap: 8 }}>
                      {replyTargetByCommentId[item.id] ? (
                        <p style={{ margin: 0, color: "#64748b", fontSize: 12 }}>Replying to {replyTargetByCommentId[item.id]}</p>
                      ) : null}
                      <textarea
                        value={replyDraftByCommentId[item.id] || ""}
                        onChange={(e) => handleReplyChange(item.id, e.target.value)}
                        rows={2}
                        placeholder="Add a public reply..."
                        style={{
                          border: "1px solid #cbd5e1",
                          borderRadius: 18,
                          padding: "9px 12px",
                          fontSize: 13,
                          resize: "vertical",
                          background: "#f8fafc",
                        }}
                      />
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => handleReplyCancel(item.id)}
                          style={{
                            border: "1px solid #cbd5e1",
                            borderRadius: 999,
                            background: "#ffffff",
                            color: "#334155",
                            fontWeight: 700,
                            fontSize: 12,
                            padding: "6px 12px",
                            cursor: "pointer",
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReplySubmit(item.id)}
                          style={{
                            border: "1px solid #1d4ed8",
                            borderRadius: 999,
                            background: "#1d4ed8",
                            color: "#fff",
                            fontWeight: 700,
                            fontSize: 12,
                            padding: "6px 12px",
                            cursor: "pointer",
                          }}
                        >
                          Post Reply
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {item.replies.length > 0 ? (
                    <div style={{ marginTop: 10, marginLeft: 40, display: "grid", gap: 8 }}>
                      {item.replies.map((reply) => (
                        <div key={reply.id} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "8px 10px" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
                            <p style={{ margin: 0, color: "#0f172a", fontSize: 12, fontWeight: 800 }}>{reply.author || "You"}</p>
                            <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>{formatRelativeTime(reply.createdAt)}</p>
                          </div>
                          <p style={{ margin: "0 0 6px", color: "#334155", fontSize: 13, lineHeight: 1.5 }}>{reply.text}</p>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              onClick={() => handleReplyLike(item.id, reply.id)}
                              style={{
                                border: "none",
                                background: "transparent",
                                color: reply.likedByMe ? "#1d4ed8" : "#64748b",
                                fontWeight: 700,
                                fontSize: 12,
                                padding: 0,
                                cursor: "pointer",
                              }}
                            >
                              {reply.likedByMe ? "Liked" : "Like"} ({reply.likes || 0})
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReplyStart(item.id, reply.author || "You")}
                              style={{
                                border: "none",
                                background: "transparent",
                                color: "#64748b",
                                fontWeight: 700,
                                fontSize: 12,
                                padding: 0,
                                cursor: "pointer",
                              }}
                            >
                              Reply
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
        {result?.meta ? (
          <p style={{ margin: "8px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.6 }}>
            Place used: <strong>{result.meta.place}</strong> | Timezone: <strong>{result.meta.tz}</strong> | UTC: <strong>{result.meta.utc}</strong>
          </p>
        ) : null}
        {typeof result?.ayanamsha === "number" ? (
          <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.6 }}>
            Lahiri ayanamsha used: <strong>{result.ayanamsha.toFixed(4)} deg</strong>
          </p>
        ) : null}
      </HomeRow>

      {result ? (
        <HomeRow
          leftColWidth={360}
          minHeight={380}
          label="YOUR GENERATED D1"
          leftContent={
            <DiamondChart
              title="Your Generated D1 (Ascendant-first numbering)"
              ascSign={result.ascSign}
              placements={result.placements}
              numberMode="asc-sign"
            />
          }
        >
          <UniversalShareBar
            mode="inline"
            shareChoices={[D1_PAGE_SHARE_KEY]}
            shareImages={buildPageShareImages("Your Generated D1 Chart", "Generated sidereal D1 chart with ascendant-first numbering.")}
            shareBaseUrl={D1_PAGE_URL}
          />
          <h2 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 24, lineHeight: 1.2 }}>
            Generated Chart (separate from sample)
          </h2>
          <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
            This chart uses ascendant-first numbering. If your ascendant is 6, the first box starts with 6,
            then continues in sequence.
          </p>
          <p style={{ margin: 0, color: "#334155", fontSize: 13, lineHeight: 1.6 }}>
            Ascendant sign number: <strong>{result.ascSign + 1}</strong>
          </p>

          <div style={{ marginTop: 14, borderTop: "1px solid #dbe4ee", paddingTop: 14 }}>
            <h3 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 18, lineHeight: 1.25 }}>
              Where is your Moon?
            </h3>
            <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 16, lineHeight: 1.7 }}>
              Check which house your Moon is in. Example: in an Aries rising chart, Moon in the 2nd house can show a strong face and voice.
              Because the 7th from the 2nd is the 8th, the partner may feel private or secretive. Generate your chart and check your Moon house.
              Comment here or message me to know more.
            </p>
            <p style={{ margin: 0, color: "#475569", fontSize: 13, lineHeight: 1.6 }}>
              Use the comment box in the sample section above to share your Moon details or questions.
            </p>
          </div>
        </HomeRow>
      ) : null}

      <HomeRow
        leftColWidth={280}
        minHeight={320}
        label="BIRTH INPUT"
        leftContent={
          <div style={{ display: "grid", gap: 10 }}>
            <strong style={{ color: "#1e3a8a", fontSize: 18 }}>Generate Your D1 / Lagna</strong>
            <p style={{ margin: 0, color: "#334155", fontSize: 13, lineHeight: 1.6 }}>
              Enter birth date, exact birth time, and birth place. The page resolves location, timezone, sidereal adjustment,
              and then redraws the chart above.
            </p>
            <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: "10px 12px", background: "#f8fafc" }}>
              <p style={{ margin: 0, color: "#0f172a", fontSize: 12, fontWeight: 700 }}>Needed for accuracy</p>
              <p style={{ margin: "6px 0 0", color: "#475569", fontSize: 12, lineHeight: 1.55 }}>
                Exact time matters because Lagna changes quickly. If the timezone service misses your place, use the manual timezone fallback.
              </p>
            </div>
          </div>
        }
      >
        <h2 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 24, lineHeight: 1.2 }}>
          Generate your own chart
        </h2>
        <p style={{ margin: "0 0 12px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
          This section follows the same HomeRow content pattern as the homepage: explanation on one side, action on the other.
        </p>
        <form onSubmit={handleGenerate} style={{ display: "grid", gap: 9 }}>
          <label style={{ display: "grid", gap: 4, color: "#1f2937", fontSize: 13, fontWeight: 700 }}>
            Birth Date
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "8px 10px", fontSize: 14 }}
            />
          </label>

          <label style={{ display: "grid", gap: 4, color: "#1f2937", fontSize: 13, fontWeight: 700 }}>
            Birth Time
            <input
              type="time"
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "8px 10px", fontSize: 14 }}
            />
          </label>

          <label style={{ display: "grid", gap: 4, color: "#1f2937", fontSize: 13, fontWeight: 700 }}>
            Birth Place (City, State, Country)
            <input
              type="text"
              value={birthPlace}
              onChange={(e) => setBirthPlace(e.target.value)}
              placeholder="Example: Jaipur, Rajasthan, India"
              style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "8px 10px", fontSize: 14 }}
            />
          </label>

          <label style={{ display: "grid", gap: 4, color: "#1f2937", fontSize: 13, fontWeight: 700 }}>
            Manual Timezone Fallback (optional)
            <input
              type="text"
              value={manualTz}
              onChange={(e) => setManualTz(e.target.value)}
              placeholder="Example: Asia/Kolkata"
              style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "8px 10px", fontSize: 14 }}
            />
          </label>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 2 }}>
            <button
              type="submit"
              style={{
                border: "1px solid #1d4ed8",
                borderRadius: 8,
                background: "linear-gradient(90deg, #1d4ed8 0%, #2563eb 100%)",
                color: "#fff",
                fontWeight: 800,
                fontSize: 13,
                padding: "8px 12px",
                cursor: "pointer",
              }}
            >
              Generate My D1 Chart
            </button>
            {status ? <span style={{ color: "#0f766e", fontSize: 12, fontWeight: 700 }}>{status}</span> : null}
            {error ? <span style={{ color: "#b91c1c", fontSize: 12, fontWeight: 700 }}>{error}</span> : null}
          </div>
        </form>

        <p style={{ margin: "12px 0 0", color: "#475569", fontSize: 12, lineHeight: 1.6 }}>
          Note: This implementation computes sidereal D1 using birth date, time, place geocoding, timezone conversion,
          and Lahiri ayanamsha adjustment. For deep consultation, D1 should still be read with D9, Dasha, and transit context.
        </p>

        <a
          href="/"
          style={{
            marginTop: 8,
            display: "inline-block",
            textDecoration: "none",
            border: "1px solid #1d4ed8",
            borderRadius: 8,
            padding: "7px 10px",
            color: "#1d4ed8",
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          Back to Marriage Reading Flow
        </a>
      </HomeRow>

      {EXTRA_LAGNA_SAMPLES.map((sample) => (
        <HomeRow
          key={sample.title}
          leftColWidth={360}
          minHeight={360}
          label={`ROW ${sample.rowNo} SAMPLE`}
          leftContent={
            <DiamondChart
              title={sample.title}
              ascSign={sample.ascSign}
              placements={sample.placements}
              chartTheme={sample.chartTheme}
              numberMode="asc-sign"
            />
          }
        >
          <UniversalShareBar
            mode="inline"
            shareChoices={[`${sample.rowNo}`]}
            shareImages={{
              [`${sample.rowNo}`]: {
                label: sample.title,
                title: sample.title,
                description: buildExtraSampleShareDescription(sample.summary),
                image: getExtraSampleShareImagePath(sample),
                slug: getExtraSampleShareSlug(sample),
                copy: `${sample.title}: ${D1_PAGE_URL}`,
              },
            }}
            shareBaseUrl={D1_PAGE_URL}
          />
          <h2 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 22, lineHeight: 1.2 }}>
            {sample.title}
          </h2>
          <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
            {sample.summary}
          </p>
          <p style={{ margin: 0, color: "#334155", fontSize: 13, lineHeight: 1.6 }}>
            Use this as a learning sample only. For real prediction, always read D1 with D9, dasha, and current transits.
          </p>
        </HomeRow>
      ))}
    </div>
  );
}
