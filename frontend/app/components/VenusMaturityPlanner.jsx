"use client";

import { useMemo, useState } from "react";
import { HomeRow } from "./HomeRow";

function calculateAgeFromDate(dateValue) {
  if (!dateValue) return null;
  const birth = new Date(dateValue);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const hasNotHadBirthdayYet =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (hasNotHadBirthdayYet) age -= 1;
  return age >= 0 ? age : null;
}

function calculateAgeFromYear(yearValue) {
  const y = Number(yearValue);
  if (!Number.isFinite(y) || y < 1900) return null;
  const now = new Date();
  return now.getFullYear() - y;
}

export default function VenusMaturityPlanner() {
  const thisYear = new Date().getFullYear();
  const [birthDate, setBirthDate] = useState("");
  const [birthYear, setBirthYear] = useState("");

  const reading = useMemo(() => {
    const resolvedYear = birthDate ? String(new Date(birthDate).getFullYear()) : birthYear;
    const resolvedBirthYear = Number(resolvedYear);
    if (!Number.isFinite(resolvedBirthYear) || resolvedBirthYear < 1900 || resolvedBirthYear > thisYear) {
      return null;
    }

    const exactAge = calculateAgeFromDate(birthDate);
    const approxAge = calculateAgeFromYear(resolvedYear);
    const age = exactAge ?? approxAge;
    if (!Number.isFinite(age)) return null;

    const year24 = resolvedBirthYear + 24;
    const year25 = resolvedBirthYear + 25;
    const year26 = resolvedBirthYear + 26;
    const year27 = resolvedBirthYear + 27;

    if (age >= 24 && age <= 27) {
      return {
        title: "You are in a strong Venus maturity phase",
        lines: [
          `Your age is ${age}, which falls in the 24 to 27 Venus maturity window.`,
          "This period is usually supportive for meaningful relationship development and marriage direction.",
          "If Venus is strong in your natal chart, partner meetings and stable commitments are more likely.",
        ],
        years: `Key Venus maturity years: ${year24}-${year25} and ${year26}-${year27}`,
      };
    }

    if (age < 24) {
      return {
        title: "Your Venus maturity window is upcoming",
        lines: [
          `Your age is ${age}. You will enter this stronger phase soon.`,
          `Your 24th year starts in ${year24}, and your 25th year starts in ${year25}.`,
          "From 24 to 27, relationship lessons and partner alignment become clearer.",
        ],
        years: `Prepare for the window: ${year24}-${year27}`,
      };
    }

    return {
      title: "Your Venus maturity window has already occurred",
      lines: [
        `Your age is ${age}. Venus maturity was strongest around your ${year24}-${year25} and ${year26}-${year27} years.`,
        "Review the important connections, relationships, and lessons you encountered in those years.",
        "Those patterns can still guide your present marriage decisions in a practical way.",
      ],
      years: `Reflection years: ${year24}-${year25} and ${year26}-${year27}`,
    };
  }, [birthDate, birthYear, thisYear]);

  const years = [];
  for (let y = thisYear; y >= 1960; y -= 1) years.push(y);

  return (
    <HomeRow
      leftColWidth={250}
      minHeight={180}
      leftContent={
        <div style={{ width: "100%", display: "grid", gap: 8 }}>
          <strong style={{ color: "#0f172a", fontSize: 14 }}>Check Your Venus Maturity</strong>
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ color: "#334155", fontSize: 12, fontWeight: 700 }}>Select your birth date</span>
            <input
              type="date"
              value={birthDate}
              onChange={(event) => {
                const nextDate = event.target.value;
                setBirthDate(nextDate);
                if (nextDate) setBirthYear(String(new Date(nextDate).getFullYear()));
              }}
              style={{ padding: "8px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
            />
          </label>
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ color: "#334155", fontSize: 12, fontWeight: 700 }}>Or select birth year</span>
            <select
              value={birthYear}
              onChange={(event) => {
                setBirthYear(event.target.value);
                if (!birthDate) return;
                const monthDay = birthDate.slice(4);
                setBirthDate(event.target.value ? `${event.target.value}${monthDay}` : "");
              }}
              style={{ padding: "8px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
            >
              <option value="">Select year</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <a
            href="https://aheadterra.com/"
            style={{
              display: "inline-block",
              textDecoration: "none",
              background: "#1d4ed8",
              color: "#ffffff",
              borderRadius: 10,
              padding: "10px 12px",
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            View Packages on AheadTerra Home
          </a>
        </div>
      }
    >
      <h3 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 20 }}>Venus Maturity Guidance</h3>
      {!reading ? (
        <p style={{ margin: 0, color: "#475569", lineHeight: 1.6 }}>
          Enter your birth date (or birth year) to see whether you are in the 24-27 Venus maturity window and which years are key for relationship decisions.
        </p>
      ) : (
        <div style={{ display: "grid", gap: 6 }}>
          <p style={{ margin: 0, color: "#0f172a", fontWeight: 800 }}>{reading.title}</p>
          <ul style={{ margin: 0, paddingLeft: 18, color: "#334155", lineHeight: 1.65 }}>
            {reading.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p style={{ margin: 0, color: "#1d4ed8", fontWeight: 700 }}>{reading.years}</p>
          <a
            href="https://aheadterra.com/"
            style={{
              marginTop: 4,
              display: "inline-block",
              width: "fit-content",
              textDecoration: "none",
              background: "#0f766e",
              color: "#ffffff",
              borderRadius: 10,
              padding: "10px 14px",
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            Start Marriage Consultation Booking
          </a>
        </div>
      )}
    </HomeRow>
  );
}
