"use client";

import "../globals.css";
import "../profile/profile.css";
import React, { useMemo, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const WHATSAPP_NUMBER = "919336254564";
const DISPLAY_PHONE = "+91 9336254564";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;

function buildWhatsappBookingText(form) {
  const lines = [
    "Hi Himanshu, I want to book a private car in Lucknow.",
    form?.tripType ? `Trip: ${form.tripType}` : null,
    form?.vehicle ? `Vehicle: ${form.vehicle}` : null,
    form?.pickup ? `Pickup: ${form.pickup}` : null,
    form?.drop ? `Drop: ${form.drop}` : null,
    form?.date ? `Date: ${form.date}` : null,
    form?.time ? `Time: ${form.time}` : null,
    form?.passengers ? `Passengers: ${form.passengers}` : null,
    form?.name ? `Name: ${form.name}` : null,
    form?.phone ? `My WhatsApp/Mobile: ${form.phone}` : null,
    form?.message ? `Notes: ${form.message}` : null,
  ].filter(Boolean);
  return lines.join("\n");
}

export default function Page19Client() {
  const rideTypes = useMemo(
    () => [
      { label: "Airport", value: "Airport Pickup/Drop" },
      { label: "Local", value: "Local Sightseeing" },
      { label: "Outstation", value: "Outstation Trip" },
      { label: "Corporate", value: "Corporate Travel" },
    ],
    []
  );

  const vehicleOptions = useMemo(
    () => [
      "Toyota Glanza (Himanshu)",
      "Sedan (Partner car)",
      "SUV (Partner car)",
    ],
    []
  );

  const galleryItems = useMemo(
    () => [
      {
        src: "/images/Travel5.jpg",
        alt: "Lucknow Airport (Amausi/LKO) private car pickup",
      },
      {
        src: "/images/Travel6.jpg",
        alt: "Toyota Glanza private car service in Lucknow",
      },
      {
        src: "/images/Travel7.jpg",
        alt: "Lucknow local sightseeing with private driver and guide",
      },
      {
        src: "/images/Travel8.jpg",
        alt: "Outstation trip from Lucknow with private car",
      },
      {
        src: "/images/Travel9.jpg",
        alt: "Comfortable private ride for airport drop and tours",
      },
    ],
    []
  );

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    pickup: "Lucknow Airport (Amausi / LKO)",
    drop: "",
    date: "",
    time: "",
    tripType: "Airport Pickup/Drop",
    vehicle: "Toyota Glanza (Himanshu)",
    passengers: "",
    message: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const whatsappBookingHref = useMemo(() => {
    const text = buildWhatsappBookingText(form);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }, [form]);

  const updateField = (key) => (event) => {
    const value = event?.target?.value ?? "";
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const name = form.name.trim();
    const phone = form.phone.trim();
    const email = form.email.trim();
    const drop = form.drop.trim();

    if (!name) {
      setError("Please enter your name.");
      return;
    }
    if (!phone) {
      setError("Please enter your mobile/WhatsApp number.");
      return;
    }
    if (!drop) {
      setError("Please enter your drop location.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        name,
        phone,
        email,
        drop,
        sourceUrl: typeof window !== "undefined" ? window.location.href : "",
      };

      const response = await fetch(`${API}/api/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.message || "Unable to send your enquiry right now. Please WhatsApp me.");
        return;
      }

      setNotice(data?.message || "Thanks! Your enquiry was sent.");
      setForm((prev) => ({
        ...prev,
        name: "",
        phone: "",
        email: "",
        drop: "",
        date: "",
        time: "",
        passengers: "",
        message: "",
      }));
    } catch (err) {
      console.error("Enquiry submit failed", err);
      setError("Network error: please try again or WhatsApp me.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <section
          style={{
            display: "flex",
            flexWrap: "wrap",
            minHeight: 260,
            background: "#f9f9f9",
            borderBottom: "2px solid #bdbdbd",
          }}
        >
          <div
            className="home-image-col"
            style={{
              flex: "0 0 360px",
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              justifyContent: "flex-start",
            }}
          >
            <img
              src="/images/Travel10.jpg"
              alt="Lucknow travel meet-up point (cafe)"
              style={{
                width: "100%",
                maxWidth: 360,
                height: "auto",
                objectFit: "cover",
                borderRadius: 12,
                boxShadow: "0 12px 26px rgba(0,0,0,0.12)",
              }}
            />
            <img
              src="/images/Travel6.jpg"
              alt="Toyota Glanza private car (Himanshu)"
              style={{
                width: "100%",
                maxWidth: 360,
                height: "auto",
                objectFit: "cover",
                borderRadius: 12,
                boxShadow: "0 12px 26px rgba(0,0,0,0.12)",
              }}
            />

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {galleryItems.map((item) => (
                <img
                  key={item.src}
                  src={item.src}
                  alt={item.alt}
                  style={{
                    width: "100%",
                    height: 110,
                    objectFit: "cover",
                    borderRadius: 12,
                    boxShadow: "0 10px 22px rgba(0,0,0,0.12)",
                  }}
                />
              ))}
            </div>

            <h2 style={{ color: "#0d47a1", margin: 0 }}>9th House (Navam Bhava) — Travel in Real Life</h2>
            <p style={{ margin: 0, color: "#555", lineHeight: 1.5 }}>
              In astrology, the <strong>Ninth House (Navam Bhava / नवम भाव)</strong> is connected to long journeys,
              pilgrimage, and travel luck. Here is the practical side: fill pickup → drop, choose ride type,
              and send booking. I’m the key contact person for my Toyota Glanza and <strong>2–3 partner cars</strong>
              via agency contacts.
            </p>
          </div>

          <div
            className="home-content-col"
            style={{
              flex: "1 1 260px",
              padding: "24px 32px",
              display: "flex",
              flexDirection: "column",
              gap: 18,
              justifyContent: "center",
            }}
          >
            <h1 style={{ marginBottom: 4 }}>Ninth House (Navam Bhava) in Astrology: नवम भाव — Travel & Journeys</h1>

            <p style={{ color: "#274153", lineHeight: 1.7, marginTop: 0 }}>
              The <strong>9th house (Navam Bhava / नवम भाव)</strong> is a classic indicator for <strong>long-distance travel</strong>,
              pilgrimage, higher learning, and the journeys that expand your worldview. If you’re traveling in or from
              <strong> Lucknow, Uttar Pradesh</strong> — especially for <strong>Amausi Airport (LKO)</strong> pickup/drop — you can book a
              <strong> private guide with my private car</strong> for a safe, punctual, and comfortable ride.
            </p>

            <section style={{ padding: 14, border: "1px solid #d9e8ff", borderRadius: 12, background: "#f4f8ff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>What does the 9th House (Navam Bhava) mean?</h2>
              <p style={{ margin: "0 0 10px 0", color: "#274153", lineHeight: 1.7 }}>
                In Vedic astrology, the 9th house is called <strong>Navam Bhava (नवम भाव)</strong>. It shows where life gives
                guidance and growth through <strong>dharma</strong> (right path), fortune, and mentors — and it’s also one of the
                strongest houses for <strong>travel and long journeys</strong>.
              </p>
              <ul style={{ marginLeft: 18, color: "#1f2a44", lineHeight: 1.7, marginTop: 0, marginBottom: 0 }}>
                <li><strong>Travel:</strong> long-distance journeys, pilgrimage, foreign trips, outstation movement</li>
                <li><strong>Higher learning:</strong> education, philosophy, spirituality, belief systems</li>
                <li><strong>Guidance:</strong> teachers (guru), mentors, blessings and support</li>
                <li><strong>Fortune:</strong> luck, providence, the “right timing” factor</li>
                <li><strong>Father:</strong> values, traditions, and inherited direction in life</li>
              </ul>
            </section>

            <div style={{ padding: 14, border: "1px solid #d1d9de", borderRadius: 12, background: "#fff" }}>
              <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Navam Bhava (9th House) — Travel Keywords</h2>
              <ul style={{ marginLeft: 18, color: "#1f2a44", lineHeight: 1.7, marginTop: 0, marginBottom: 0 }}>
                <li>Long journeys, outstation travel, foreign travel</li>
                <li>Pilgrimage and spiritual travel</li>
                <li>Guidance from mentors (guru), auspicious support and luck</li>
                <li>Learning through travel and new cultures</li>
              </ul>
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 360px", padding: 14, border: "1px solid #d9e8ff", borderRadius: 12, background: "#f4f8ff" }}>
                <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Book a Ride</h2>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                  {rideTypes.map((t) => {
                    const active = form.tripType === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, tripType: t.value }))}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 999,
                          border: `1px solid ${active ? "#0d47a1" : "#d1d9de"}`,
                          background: active ? "#0d47a1" : "#fff",
                          color: active ? "#fff" : "#1f2a44",
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div>
                      <label htmlFor="enq-name" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Your Name*
                      </label>
                      <input
                        id="enq-name"
                        value={form.name}
                        onChange={updateField("name")}
                        placeholder="Full name"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                        autoComplete="name"
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-phone" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Mobile / WhatsApp*
                      </label>
                      <input
                        id="enq-phone"
                        value={form.phone}
                        onChange={updateField("phone")}
                        placeholder="e.g. +91 93xxxxxxx"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                        autoComplete="tel"
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div>
                      <label htmlFor="enq-vehicle" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Car / Vehicle
                      </label>
                      <select
                        id="enq-vehicle"
                        value={form.vehicle}
                        onChange={updateField("vehicle")}
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      >
                        {vehicleOptions.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                      <div style={{ fontSize: 12, color: "#4a6071", marginTop: 6 }}>
                        Toyota Glanza is my personal car. Partner cars depend on availability.
                      </div>
                    </div>
                    <div>
                      <label htmlFor="enq-email" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Email (optional)
                      </label>
                      <input
                        id="enq-email"
                        type="email"
                        value={form.email}
                        onChange={updateField("email")}
                        placeholder="you@example.com"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enq-pickup" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Pickup
                    </label>
                    <input
                      id="enq-pickup"
                      value={form.pickup}
                      onChange={updateField("pickup")}
                      placeholder="Lucknow Airport (Amausi / LKO)"
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                    />
                  </div>

                  <div>
                    <label htmlFor="enq-drop" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Drop Location*
                    </label>
                    <input
                      id="enq-drop"
                      value={form.drop}
                      onChange={updateField("drop")}
                      placeholder="e.g. Hazratganj / Gomti Nagar / Ayodhya / Varanasi"
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                    <div>
                      <label htmlFor="enq-date" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Date
                      </label>
                      <input
                        id="enq-date"
                        type="date"
                        value={form.date}
                        onChange={updateField("date")}
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-time" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Time
                      </label>
                      <input
                        id="enq-time"
                        type="time"
                        value={form.time}
                        onChange={updateField("time")}
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-passengers" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                        Passengers
                      </label>
                      <input
                        id="enq-passengers"
                        value={form.passengers}
                        onChange={updateField("passengers")}
                        placeholder="e.g. 2"
                        style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enq-message" style={{ display: "block", fontWeight: 700, marginBottom: 6, color: "#1f2a44" }}>
                      Notes (optional)
                    </label>
                    <textarea
                      id="enq-message"
                      value={form.message}
                      onChange={updateField("message")}
                      placeholder="Flight time, hotel name, luggage, return trip, etc."
                      rows={3}
                      style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d9de" }}
                    />
                  </div>

                  {error ? (
                    <div style={{ background: "#fff3f3", border: "1px solid #ffd2d2", color: "#7a0b0b", padding: 10, borderRadius: 10 }}>
                      {error}
                    </div>
                  ) : null}
                  {notice ? (
                    <div style={{ background: "#f0fff4", border: "1px solid #c8f0d4", color: "#14532d", padding: 10, borderRadius: 10 }}>
                      {notice}
                    </div>
                  ) : null}

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        padding: "10px 14px",
                        borderRadius: 10,
                        border: "1px solid #0d47a1",
                        background: submitting ? "#d9e8ff" : "#0d47a1",
                        color: submitting ? "#0d47a1" : "#fff",
                        fontWeight: 800,
                        cursor: submitting ? "not-allowed" : "pointer",
                      }}
                    >
                      {submitting ? "Sending…" : "Book Now (Send Enquiry)"}
                    </button>
                    <a
                      href={whatsappBookingHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#1976d2", textDecoration: "underline", fontWeight: 800 }}
                    >
                      WhatsApp Booking
                    </a>
                  </div>
                </form>
              </div>

              <div style={{ flex: "1 1 260px", padding: 14, border: "1px solid #d1d9de", borderRadius: 12, background: "#fff" }}>
                <h2 style={{ margin: "0 0 10px 0", color: "#0d366e" }}>Key Person</h2>
                <p style={{ margin: 0, color: "#1f2a44", lineHeight: 1.6 }}>
                  <strong>Himanshu Tiwari</strong> (Lucknow)
                  <br />
                  <strong>Mobile / WhatsApp:</strong>{" "}
                  <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>
                    {DISPLAY_PHONE}
                  </a>
                  <br />
                  <strong>Email:</strong>{" "}
                  <a href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2", textDecoration: "underline" }}>
                    himanshu@aheadterra.com
                  </a>
                </p>

                <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <img
                    src="/images/Travel6.jpg"
                    alt="Toyota Glanza car"
                    style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 12, boxShadow: "0 10px 22px rgba(0,0,0,0.12)" }}
                  />
                  <img
                    src="/images/Travel10.jpg"
                    alt="Cafe meet-up / waiting point"
                    style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 12, boxShadow: "0 10px 22px rgba(0,0,0,0.12)" }}
                  />
                </div>

                <div style={{ marginTop: 12, color: "#274153", lineHeight: 1.6 }}>
                  <p style={{ margin: "0 0 8px 0" }}>
                    <strong>Fleet:</strong> Toyota Glanza (my car) + 2–3 cars available via partner agencies.
                  </p>
                  <p style={{ margin: 0, fontSize: 14, color: "#4a6071" }}>
                    Share your pickup, drop, date/time and passengers. I’ll confirm availability and price.
                  </p>
                </div>
              </div>
            </div>

            <h2 style={{ marginBottom: 6 }}>Services</h2>
            <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.7 }}>
              <li>Lucknow Airport (Amausi / LKO) pickup & drop</li>
              <li>Hotel pickup & drop in Lucknow (Gomti Nagar, Hazratganj, Indira Nagar, Alambagh, Charbagh)</li>
              <li>Local sightseeing in Lucknow (private guide + driver)</li>
              <li>Outstation trips from Lucknow (day trips and multi-day)</li>
              <li>Family travel and corporate travel</li>
            </ul>

            <h2 style={{ marginBottom: 6 }}>Where can I drop you?</h2>
            <p style={{ color: "#274153", lineHeight: 1.7, marginTop: 0 }}>
              Anywhere in Lucknow city and popular nearby routes. Common drop locations include:
            </p>
            <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.7 }}>
              <li>Lucknow: Gomti Nagar, Hazratganj, Charbagh Railway Station, Alambagh, Indira Nagar</li>
              <li>Ayodhya, Prayagraj, Varanasi</li>
              <li>Kanpur, Unnao, Rae Bareli, Sitapur, Hardoi</li>
              <li>Agra, Noida, Ghaziabad, Delhi NCR (on request)</li>
              <li>Gorakhpur and other Uttar Pradesh destinations (on request)</li>
            </ul>

            <h2 style={{ marginBottom: 6 }}>Quick Booking</h2>
            <p style={{ color: "#274153", lineHeight: 1.7, marginTop: 0 }}>
              Use the booking card above to request your ride — similar to an app booking flow.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
