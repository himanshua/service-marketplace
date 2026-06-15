#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const args = {
    input: "",
    output: "tools/output/contactable_customers.csv",
    limit: 2,
    sendDemo: false,
    endpoint: "https://httpbin.org/post",
    message: "Hi from AheadTerra. We have a quick update for you.",
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--input") args.input = argv[i + 1] || "";
    if (token === "--output") args.output = argv[i + 1] || args.output;
    if (token === "--limit") args.limit = Number(argv[i + 1] || 2);
    if (token === "--send-demo") args.sendDemo = true;
    if (token === "--endpoint") args.endpoint = argv[i + 1] || args.endpoint;
    if (token === "--message") args.message = argv[i + 1] || args.message;
  }

  return args;
}

function detectDelimiter(headerLine) {
  const tabCount = (headerLine.match(/\t/g) || []).length;
  const commaCount = (headerLine.match(/,/g) || []).length;
  return tabCount >= commaCount ? "\t" : ",";
}

function parseDelimitedLine(line, delimiter) {
  const out = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    const next = line[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes && ch === delimiter) {
      out.push(cur);
      cur = "";
      continue;
    }

    cur += ch;
  }

  out.push(cur);
  return out;
}

function parseTable(text) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    return { headers: [], rows: [] };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = parseDelimitedLine(lines[0], delimiter).map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const cols = parseDelimitedLine(line, delimiter);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = (cols[idx] || "").trim();
    });
    return row;
  });

  return { headers, rows };
}

function looksLikeEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function normalizePhone(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const hasPlus = raw.startsWith("+");
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7) return "";
  return hasPlus ? `+${digits}` : digits;
}

function findInJson(value) {
  if (!value || typeof value !== "string") return { email: "", phone: "" };
  const trimmed = value.trim();
  if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) return { email: "", phone: "" };

  try {
    const parsed = JSON.parse(trimmed);
    const queue = [parsed];
    let foundEmail = "";
    let foundPhone = "";

    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur == null) continue;
      if (typeof cur === "string") {
        if (!foundEmail && looksLikeEmail(cur)) foundEmail = cur.trim();
        if (!foundPhone) {
          const p = normalizePhone(cur);
          if (p) foundPhone = p;
        }
      } else if (Array.isArray(cur)) {
        queue.push(...cur);
      } else if (typeof cur === "object") {
        queue.push(...Object.values(cur));
      }
      if (foundEmail && foundPhone) break;
    }

    return { email: foundEmail, phone: foundPhone };
  } catch {
    return { email: "", phone: "" };
  }
}

function firstNonEmpty(row, keys) {
  for (const key of keys) {
    const value = String(row[key] || "").trim();
    if (value) return value;
  }
  return "";
}

function extractContacts(rows) {
  const emailKeys = ["customer_email", "email", "user_email"];
  const phoneKeys = ["customer_phone", "phone", "mobile", "msisdn"];
  const jsonKeys = ["data", "extra_data", "customer_data", "customer_extra_data"];

  const seen = new Set();
  const contactable = [];

  for (const row of rows) {
    const customerId = firstNonEmpty(row, ["customer_id", "user_id", "id"]);
    const customerName = firstNonEmpty(row, ["customer_name", "name", "username"]);

    let email = firstNonEmpty(row, emailKeys);
    let phone = normalizePhone(firstNonEmpty(row, phoneKeys));

    if (!looksLikeEmail(email)) email = "";

    if (!email || !phone) {
      for (const key of jsonKeys) {
        const nested = findInJson(row[key]);
        if (!email && nested.email) email = nested.email;
        if (!phone && nested.phone) phone = nested.phone;
      }
    }

    if (!email && !phone) continue;

    const key = `${email}|${phone}`;
    if (seen.has(key)) continue;
    seen.add(key);

    contactable.push({
      customer_id: customerId,
      customer_name: customerName,
      customer_email: email,
      customer_phone: phone,
      preferred_channel: email ? "email" : "phone",
    });
  }

  return contactable;
}

function toCsv(rows) {
  const headers = ["customer_id", "customer_name", "customer_email", "customer_phone", "preferred_channel"];
  const escape = (value) => {
    const s = String(value ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  return [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(",")),
  ].join("\n");
}

async function sendDemoBatch(rows, endpoint, message) {
  const payloads = rows.map((row) => ({
    customerId: row.customer_id,
    customerName: row.customer_name,
    channel: row.preferred_channel,
    email: row.customer_email,
    phone: row.customer_phone,
    message,
    mode: "demo",
  }));

  const responses = [];
  for (const payload of payloads) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    responses.push({
      customerId: payload.customerId,
      status: response.status,
      ok: response.ok,
    });
  }

  return responses;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.input) {
    console.error("Missing --input. Example: node tools/customer_outreach_demo.js --input data/customers.tsv --limit 2 --send-demo");
    process.exit(1);
  }

  const inputPath = path.resolve(args.input);
  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(inputPath, "utf8");
  const { rows } = parseTable(raw);
  const contactable = extractContacts(rows);

  const outputPath = path.resolve(args.output);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, toCsv(contactable), "utf8");

  console.log(`Total rows parsed: ${rows.length}`);
  console.log(`Contactable customers: ${contactable.length}`);
  console.log(`Saved contacts to: ${outputPath}`);

  const demoBatch = contactable.slice(0, Math.max(0, args.limit));
  if (demoBatch.length === 0) {
    console.log("No contactable customers found for demo batch.");
    return;
  }

  console.log("Demo batch:");
  demoBatch.forEach((row, idx) => {
    console.log(`${idx + 1}. id=${row.customer_id} name=${row.customer_name} channel=${row.preferred_channel} email=${row.customer_email || "-"} phone=${row.customer_phone || "-"}`);
  });

  if (args.sendDemo) {
    console.log(`Sending demo batch to: ${args.endpoint}`);
    const results = await sendDemoBatch(demoBatch, args.endpoint, args.message);
    console.log("Demo API results:");
    results.forEach((r) => {
      console.log(`customerId=${r.customerId} status=${r.status} ok=${r.ok}`);
    });
  } else {
    console.log("Dry run only. Add --send-demo to post demo payloads.");
  }

  console.log("Important: message only customers who provided consent/opt-in.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
