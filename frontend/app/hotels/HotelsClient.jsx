"use client";

import { useMemo, useState } from "react";
import { HomeRow } from "../components/HomeRow";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function HotelsClient() {
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    city: "Lucknow",
    preferredHotelOrArea: "",
    checkIn: "",
    checkOut: "",
    rooms: "1",
    adults: "2",
    children: "0",
    budget: "",
    message: "",
  });

  const minDate = useMemo(() => todayISO(), []);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    setStatus({ type: "idle", message: "" });
    setSubmitting(true);
    try {
      const messageLines = [
        form.preferredHotelOrArea ? `Preferred: ${form.preferredHotelOrArea}` : null,
        form.city ? `City: ${form.city}` : null,
        form.checkIn ? `Check-in: ${form.checkIn}` : null,
        form.checkOut ? `Check-out: ${form.checkOut}` : null,
        form.rooms ? `Rooms: ${form.rooms}` : null,
        `Guests: ${form.adults || "0"} adults, ${form.children || "0"} children`,
        form.budget ? `Budget: ${form.budget}` : null,
        form.message ? `Note: ${form.message}` : null,
      ].filter(Boolean);

      const payload = {
        enquiryType: "hotel",
        name: form.name,
        phone: form.phone,
        email: form.email,
        timeline: form.checkIn || "",
        budget: form.budget || "",
        message: messageLines.join("\n"),
        sourceUrl:
          typeof window !== "undefined" ? window.location.href : "/hotels",
        meta: {
          hotel: {
            city: form.city,
            preferredHotelOrArea: form.preferredHotelOrArea,
            checkIn: form.checkIn,
            checkOut: form.checkOut,
            rooms: Number(form.rooms || 0),
            adults: Number(form.adults || 0),
            children: Number(form.children || 0),
          },
        },
      };

      const res = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || data?.message || "Failed to send request");
      }

      setStatus({
        type: "success",
        message: "Request sent. We will contact you shortly.",
      });
      setForm((prev) => ({
        ...prev,
        preferredHotelOrArea: "",
        checkIn: "",
        checkOut: "",
        budget: "",
        message: "",
      }));
    } catch (err) {
      setStatus({
        type: "error",
        message: err?.message || "Something went wrong",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen">
      <section data-cms-section="hero" className="home-container" style={{ paddingTop: 14, paddingBottom: 28 }}>
        <HomeRow
          title="Hotel Booking"
          image="/images/travel14.jpeg"
          imageAlt="Hotel booking support"
          leftColWidth={320}
        >
          <div className="mx-auto w-full max-w-3xl">
        <h1 data-cms-field="title" className="text-3xl font-semibold tracking-tight">
          Hotel Booking Request
        </h1>
        <p data-cms-field="subtitle" className="mt-2 text-sm opacity-80">
          Send your requirement — we’ll confirm availability and best price on
          WhatsApp/call.
        </p>

        <form
          onSubmit={onSubmit}
          className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 md:p-6"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="grid gap-1 text-sm">
              <span className="opacity-80">Name</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                required
                autoComplete="name"
              />
            </label>

            <label className="grid gap-1 text-sm">
              <span className="opacity-80">Phone (WhatsApp)</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                required
                autoComplete="tel"
              />
            </label>

            <label className="grid gap-1 text-sm">
              <span className="opacity-80">Email (optional)</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                type="email"
                autoComplete="email"
              />
            </label>

            <label className="grid gap-1 text-sm">
              <span className="opacity-80">City</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.city}
                onChange={(e) => updateField("city", e.target.value)}
                placeholder="Lucknow"
              />
            </label>

            <label className="grid gap-1 text-sm md:col-span-2">
              <span className="opacity-80">Preferred hotel / area (optional)</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.preferredHotelOrArea}
                onChange={(e) =>
                  updateField("preferredHotelOrArea", e.target.value)
                }
                placeholder="e.g., Gomti Nagar, Hazratganj, near station"
              />
            </label>

            <label className="grid gap-1 text-sm">
              <span className="opacity-80">Check-in</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.checkIn}
                onChange={(e) => updateField("checkIn", e.target.value)}
                type="date"
                min={minDate}
                required
              />
            </label>

            <label className="grid gap-1 text-sm">
              <span className="opacity-80">Check-out</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.checkOut}
                onChange={(e) => updateField("checkOut", e.target.value)}
                type="date"
                min={form.checkIn || minDate}
                required
              />
            </label>

            <label className="grid gap-1 text-sm">
              <span className="opacity-80">Rooms</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.rooms}
                onChange={(e) => updateField("rooms", e.target.value)}
                type="number"
                min={1}
                required
              />
            </label>

            <label className="grid gap-1 text-sm">
              <span className="opacity-80">Adults</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.adults}
                onChange={(e) => updateField("adults", e.target.value)}
                type="number"
                min={1}
                required
              />
            </label>

            <label className="grid gap-1 text-sm">
              <span className="opacity-80">Children</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.children}
                onChange={(e) => updateField("children", e.target.value)}
                type="number"
                min={0}
              />
            </label>

            <label className="grid gap-1 text-sm">
              <span className="opacity-80">Budget (optional)</span>
              <input
                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.budget}
                onChange={(e) => updateField("budget", e.target.value)}
                placeholder="e.g., ₹2,500/night"
              />
            </label>

            <label className="grid gap-1 text-sm md:col-span-2">
              <span className="opacity-80">Message (optional)</span>
              <textarea
                className="min-h-[100px] w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2"
                value={form.message}
                onChange={(e) => updateField("message", e.target.value)}
                placeholder="Any special requests (early check-in, breakfast, couple/family, etc.)"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-white/90 px-4 py-2 text-sm font-medium text-black disabled:opacity-60"
            >
              {submitting ? "Sending…" : "Send Request"}
            </button>

            {status.type === "success" ? (
              <p className="text-sm text-green-300">{status.message}</p>
            ) : null}
            {status.type === "error" ? (
              <p className="text-sm text-red-300">{status.message}</p>
            ) : null}
          </div>
        </form>
          </div>
        </HomeRow>
      </section>
      <section data-cms-section="services" className="home-container" style={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Services section content */}
      </section>
    </main>
  );
}
