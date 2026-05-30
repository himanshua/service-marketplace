import express from "express";

const router = express.Router();

const HORIZONS_TARGETS = {
  Sun: "10",
  Moon: "301",
  Mercury: "199",
  Venus: "299",
  Mars: "499",
  Jupiter: "599",
  Saturn: "699",
};

const CACHE_TTL_MS = 5 * 60 * 1000;
const longitudeCache = new Map();

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function normalizeDeg(value) {
  const out = value % 360;
  return out < 0 ? out + 360 : out;
}

function toDeg(value) {
  return (value * 180) / Math.PI;
}

function formatHorizonsCalTime(dateUtc) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const year = dateUtc.getUTCFullYear();
  const month = months[dateUtc.getUTCMonth()];
  const day = String(dateUtc.getUTCDate()).padStart(2, "0");
  const hour = String(dateUtc.getUTCHours()).padStart(2, "0");
  const minute = String(dateUtc.getUTCMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

function parseHorizonsLongitude(resultText) {
  const lines = String(resultText || "").split(/\r?\n/);
  const startIndex = lines.findIndex((line) => line.includes("$$SOE"));
  const dataLines = startIndex >= 0 ? lines.slice(startIndex + 1) : lines;

  for (const line of dataLines) {
    if (!line.trim() || line.includes("$$EOE")) {
      continue;
    }

    const csvParts = line
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    // VECTORS + CSV format returns: JD, Calendar Date, X, Y, Z, ...
    if (csvParts.length >= 4) {
      const x = Number(csvParts[2]);
      const y = Number(csvParts[3]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        return normalizeDeg(toDeg(Math.atan2(y, x)));
      }
    }

    // Fallback for occasional non-standard line formatting.
    const numericParts = line.match(/[-+]?\d*\.?\d+(?:[Ee][-+]?\d+)?/g) || [];
    if (numericParts.length >= 6) {
      const x = Number(numericParts[2]);
      const y = Number(numericParts[3]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        return normalizeDeg(toDeg(Math.atan2(y, x)));
      }
    }
  }

  throw new Error("Unable to parse Horizons longitude");
}

async function fetchHorizonsLongitude(command, utcDate) {
  const key = `${command}:${utcDate.toISOString().slice(0, 16)}`;
  const cached = longitudeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.longitude;
  }

  const tlist = formatHorizonsCalTime(utcDate);
  const url = new URL("https://ssd.jpl.nasa.gov/api/horizons.api");
  url.searchParams.set("format", "json");
  url.searchParams.set("EPHEM_TYPE", "VECTORS");
  url.searchParams.set("COMMAND", `'${command}'`);
  url.searchParams.set("CENTER", "'500@399'");
  url.searchParams.set("TLIST", `'${tlist}'`);
  url.searchParams.set("TLIST_TYPE", "CAL");
  url.searchParams.set("REF_PLANE", "ECLIPTIC");
  url.searchParams.set("OUT_UNITS", "AU-D");
  url.searchParams.set("VEC_TABLE", "1");
  url.searchParams.set("CSV_FORMAT", "YES");
  url.searchParams.set("TIME_TYPE", "UT");
  url.searchParams.set("OBJ_DATA", "NO");

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Horizons request failed (${response.status})`);
  }

  const payload = await response.json();
  if (payload?.error) {
    throw new Error(payload.error);
  }

  const longitude = parseHorizonsLongitude(payload?.result);
  longitudeCache.set(key, {
    longitude,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
  return longitude;
}

async function fetchHorizonsLongitudeWithRetry(command, utcDate) {
  const maxAttempts = 3;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fetchHorizonsLongitude(command, utcDate);
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await wait(250 * attempt);
      }
    }
  }

  throw lastError || new Error("Horizons request failed");
}

router.get("/planet-longitudes", async (req, res, next) => {
  try {
    const utc = String(req.query.utc || "").trim();
    if (!utc) {
      return res.status(400).json({ message: "Missing required query param: utc" });
    }

    const utcDate = new Date(utc);
    if (Number.isNaN(utcDate.getTime())) {
      return res.status(400).json({ message: "Invalid utc datetime" });
    }

    const entries = [];
    for (const [name, command] of Object.entries(HORIZONS_TARGETS)) {
      const longitude = await fetchHorizonsLongitudeWithRetry(command, utcDate);
      entries.push([name, longitude]);
    }

    return res.json({
      ok: true,
      utc: utcDate.toISOString(),
      longitudes: Object.fromEntries(entries),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;