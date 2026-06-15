"use client";

import { useMemo, useState } from "react";

function detectDelimiter(headerLine) {
  const tabs = (headerLine.match(/\t/g) || []).length;
  const commas = (headerLine.match(/,/g) || []).length;
  return tabs >= commas ? "\t" : ",";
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

function parseTextTable(text) {
  const lines = String(text || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) return { headers: [], rows: [] };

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

function findJsonContacts(value) {
  if (!value || typeof value !== "string") return { email: "", phone: "", social: "" };
  const trimmed = value.trim();
  if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) return { email: "", phone: "", social: "" };

  const socialRegex = /(https?:\/\/(?:www\.)?(?:instagram|facebook|linkedin|tiktok|x\.com|twitter)\.[^\s"']+)/i;

  try {
    const parsed = JSON.parse(trimmed);
    const queue = [parsed];
    let email = "";
    let phone = "";
    let social = "";

    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur == null) continue;

      if (typeof cur === "string") {
        if (!email && looksLikeEmail(cur)) email = cur.trim();
        if (!phone) {
          const p = normalizePhone(cur);
          if (p) phone = p;
        }
        if (!social) {
          const m = cur.match(socialRegex);
          if (m?.[1]) social = m[1];
        }
      } else if (Array.isArray(cur)) {
        queue.push(...cur);
      } else if (typeof cur === "object") {
        queue.push(...Object.values(cur));
      }

      if (email && phone && social) break;
    }

    return { email, phone, social };
  } catch {
    return { email: "", phone: "", social: "" };
  }
}

function firstNonEmpty(row, keys) {
  for (const key of keys) {
    const value = String(row[key] || "").trim();
    if (value) return value;
  }
  return "";
}

function extractContactRows(rows) {
  const emailKeys = ["customer_email", "email", "user_email"];
  const phoneKeys = ["customer_phone", "phone", "mobile", "msisdn", "whatsapp", "whatsapp_phone"];
  const socialKeys = ["social_link", "instagram", "facebook", "linkedin", "twitter", "x", "tiktok"];
  const jsonKeys = ["data", "extra_data", "customer_data", "customer_extra_data"];

  return rows.map((row) => {
    const customerId = firstNonEmpty(row, ["customer_id", "id", "user_id"]);
    const customerName = firstNonEmpty(row, ["customer_name", "name", "username"]);
    const birthDay = firstNonEmpty(row, ["birth_day", "customer_birth_day"]);
    const birthPlace = firstNonEmpty(row, ["birth_place", "customer_birth_place"]);

    let email = firstNonEmpty(row, emailKeys);
    if (!looksLikeEmail(email)) email = "";

    let phone = normalizePhone(firstNonEmpty(row, phoneKeys));
    let socialLink = firstNonEmpty(row, socialKeys);

    for (const key of jsonKeys) {
      const nested = findJsonContacts(row[key]);
      if (!email && nested.email) email = nested.email;
      if (!phone && nested.phone) phone = nested.phone;
      if (!socialLink && nested.social) socialLink = nested.social;
    }

    const whatsappLink = phone ? `https://wa.me/${phone.replace(/^\+/, "")}` : "";

    return {
      customerId,
      customerName,
      birthDay,
      birthPlace,
      email,
      phone,
      whatsappLink,
      socialLink,
      hasReachable: Boolean(email || phone || socialLink),
    };
  });
}

export default function CustomerOutreachClient() {
  const [rawInput, setRawInput] = useState("");
  const [status, setStatus] = useState("");
  const [demoResult, setDemoResult] = useState(null);

  const parsed = useMemo(() => parseTextTable(rawInput), [rawInput]);
  const contactRows = useMemo(() => extractContactRows(parsed.rows), [parsed.rows]);
  const reachableRows = useMemo(() => contactRows.filter((r) => r.hasReachable), [contactRows]);
  const firstTwo = useMemo(() => reachableRows.slice(0, 2), [reachableRows]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawInput(text);
    setStatus(`Loaded ${file.name}`);
  };

  const handleDemoSend = async () => {
    setStatus("Sending demo...");
    setDemoResult(null);

    try {
      const response = await fetch("/api/customer-outreach/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customers: firstTwo,
          message: "Hi from AheadTerra. This is a demo outreach message.",
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "Demo send failed");
      }

      setDemoResult(payload);
      setStatus("Demo sent successfully.");
    } catch (error) {
      setStatus(`Demo send failed: ${error.message}`);
    }
  };

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "20px 14px 40px" }}>
      <h1 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 30 }}>Customer Outreach Tool</h1>
      <p style={{ margin: "0 0 12px", color: "#334155", lineHeight: 1.7 }}>
        Upload or paste your CSV/TSV export. This tool extracts only available contact channels (email, phone/WhatsApp, social links).
        It does not guess private contact details from birth data or names.
      </p>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <label style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 12px", background: "#fff", cursor: "pointer" }}>
          Upload file
          <input type="file" accept=".csv,.tsv,.txt" style={{ display: "none" }} onChange={handleFile} />
        </label>
        <button
          type="button"
          onClick={handleDemoSend}
          disabled={firstTwo.length === 0}
          style={{
            border: "1px solid #1d4ed8",
            borderRadius: 10,
            padding: "8px 12px",
            background: firstTwo.length === 0 ? "#e2e8f0" : "#1d4ed8",
            color: "#fff",
            fontWeight: 700,
            cursor: firstTwo.length === 0 ? "not-allowed" : "pointer",
          }}
        >
          Send 2-customer demo
        </button>
      </div>

      <textarea
        value={rawInput}
        onChange={(e) => setRawInput(e.target.value)}
        placeholder="Paste your export here (header + rows)..."
        style={{ width: "100%", minHeight: 180, borderRadius: 10, border: "1px solid #cbd5e1", padding: 10, marginBottom: 10 }}
      />

      <p style={{ margin: "0 0 10px", color: "#475569", fontSize: 14 }}>
        Parsed rows: {parsed.rows.length} | Reachable (email/phone/social): {reachableRows.length} | Demo candidates: {firstTwo.length}
      </p>
      {status ? <p style={{ margin: "0 0 14px", color: "#0f172a", fontWeight: 600 }}>{status}</p> : null}

      <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 12, background: "#fff" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 980 }}>
          <thead>
            <tr style={{ background: "#f8fafc" }}>
              <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Customer ID</th>
              <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Name</th>
              <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Birth Day</th>
              <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Birth Place</th>
              <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Email</th>
              <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Phone</th>
              <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>WhatsApp</th>
              <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Social</th>
            </tr>
          </thead>
          <tbody>
            {contactRows.slice(0, 200).map((row, idx) => (
              <tr key={`${row.customerId}-${idx}`}>
                <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>{row.customerId || "-"}</td>
                <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>{row.customerName || "-"}</td>
                <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>{row.birthDay || "-"}</td>
                <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>{row.birthPlace || "-"}</td>
                <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>{row.email || "-"}</td>
                <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>{row.phone || "-"}</td>
                <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>
                  {row.whatsappLink ? (
                    <a href={row.whatsappLink} target="_blank" rel="noreferrer" style={{ color: "#1d4ed8" }}>
                      open
                    </a>
                  ) : "-"}
                </td>
                <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>
                  {row.socialLink ? (
                    <a href={row.socialLink} target="_blank" rel="noreferrer" style={{ color: "#1d4ed8" }}>
                      link
                    </a>
                  ) : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {demoResult?.results ? (
        <div style={{ marginTop: 16, padding: 12, border: "1px solid #bbf7d0", borderRadius: 12, background: "#f0fdf4" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>Demo API Results</h2>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {demoResult.results.map((r, idx) => (
              <li key={`${r.customerId}-${idx}`}>
                customerId={r.customerId} status={r.status} ok={String(r.ok)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </main>
  );
}
