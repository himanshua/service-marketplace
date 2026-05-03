"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const defaultAvatar = "/images/default-avatar.png";

export default function ServicesClient() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const nextValue = (searchParams.get("q") || "").trim();
    setSearchTerm(nextValue);
  }, [searchParams]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/api/services`);
        const data = await res.json();
        if (!res.ok) throw new Error("Failed to fetch services");
        setServices(data);
      } catch (e) {
        setErr(e.message);
      } finally {
        setLoading(false);
      }
    })();

    const token = localStorage.getItem("token");
    if (token) {
      (async () => {
        try {
          const res = await fetch(`${API}/api/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json();
          if (res.ok) {
            setUser(data.user);
            setUserRole(data.user.role);
          }
        } catch (e) {
          console.error("Auth check failed:", e);
        }
      })();
    }
  }, []);

  function handleStartChat(service) {
    const user = JSON.parse(localStorage.getItem("user"));
    router.push("/chat", {
      state: {
        expertName: service.provider.name,
        serviceTitle: service.title,
        userName: user?.name || "",
      },
    });
  }

  function updateSearchInUrl(value) {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = value.trim();
    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }
    const query = params.toString();
    router.replace(`/services${query ? `?${query}` : ""}`);
  }

  const normalizedQuery = searchTerm.toLowerCase();
  const visibleServices = normalizedQuery
    ? services.filter((service) => {
        const haystack = [
          service?.title,
          service?.description,
          service?.category,
          service?.provider?.name,
          service?.provider?.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : services;

  if (loading) return <main style={{ padding: 20 }}>Loading services…</main>;
  if (err) return <main style={{ padding: 20, color: "crimson" }}>{err}</main>;

  return (
    <main style={{ padding: 20, maxWidth: 800, margin: "40px auto" }}>
      <h1>Services</h1>
      <div style={{ margin: "12px 0 18px" }}>
        <label htmlFor="services-search" style={{ display: "block", fontWeight: 600, marginBottom: 8 }}>
          Search services
        </label>
        <input
          id="services-search"
          type="search"
          value={searchTerm}
          onChange={(event) => {
            const next = event.target.value;
            setSearchTerm(next);
            updateSearchInUrl(next);
          }}
          placeholder="Try tarot, astrology, chat, career..."
          style={{
            width: "100%",
            maxWidth: 460,
            padding: "10px 12px",
            border: "1px solid #c4cedf",
            borderRadius: 8,
            fontSize: 15,
          }}
        />
      </div>
      {userRole === "useradmin" && <p><Link href="/services/create">+ Create New Service</Link></p>}

      {visibleServices.length === 0 ? (
        <p>
          {normalizedQuery
            ? `No services found for "${searchTerm.trim()}".`
            : "No services available."}
        </p>
      ) : (
        <ul
          style={{
            listStyle: "none",
            padding: 0,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
            gap: 20,
          }}
        >
          {visibleServices.map((service) => (
            <li key={service._id || service.title} style={{ border: "1px solid #ccc", padding: 16 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <img
                  src={service?.provider?.avatarUrl || defaultAvatar}
                  alt={`${service?.provider?.name || "Provider"} avatar`}
                  style={{
                    width: "100%",
                    maxHeight: 240,
                    borderRadius: 12,
                    objectFit: "cover",
                    border: "1px solid #ddd",
                  }}
                />
                <div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <p>Price: ${service.price}</p>
                  <p style={{ fontWeight: 600 }}>
                    Estimated delivery: {service.estimatedDays ? `${service.estimatedDays} days` : "2–3 days"}
                  </p>
                  <p>Category: {service.category}</p>
                  <p>
                    Provider: {service?.provider?.name || "Service Provider"}
                    {service?.provider?.email ? ` (${service.provider.email})` : ""}
                  </p>
                  <div style={{ marginTop: 8 }}>
                    <a
                      href="https://www.fiverr.com/himanshutiwari"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#1976d2", fontWeight: 600 }}
                    >
                      Read customer reviews on Fiverr
                    </a>
                  </div>

                  {userRole === "useradmin" && (
                    <p>
                      <Link href={`/admin/providers/${service?.provider?._id || ""}/image`}>Add / Update Image</Link>
                    </p>
                  )}

                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
                    <Link href={`/services/${service._id}`}>
                      <button
                        style={{
                          background: "#0b74de",
                          color: "#fff",
                          padding: "10px 14px",
                          borderRadius: 8,
                          border: "none",
                          cursor: "pointer",
                        }}
                      >
                        Order Now
                      </button>
                    </Link>
                    <Link href={`/services/${service._id}`}>View Details</Link>
                  </div>

                  {user && (
                    <div style={{ marginTop: 10 }}>
                      <Link
                        href={`/chat?expertId=${service?.provider?._id || ""}&serviceTitle=${encodeURIComponent(service.title || "")}`}
                      >
                        <button>Start Chat</button>
                      </Link>
                    </div>
                  )}

                  {userRole === "useradmin" && (
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <Link href={`/services/${service._id}/edit`}>
                        <button>Edit</button>
                      </Link>
                      <button
                        onClick={async () => {
                          if (confirm("Are you sure you want to delete this service?")) {
                            const token = localStorage.getItem("token");
                            const res = await fetch(`${API}/api/services/${service._id}`, {
                              method: "DELETE",
                              headers: { Authorization: `Bearer ${token}` },
                            });
                            if (res.ok) {
                              alert("Service deleted");
                              setServices(services.filter((s) => s._id !== service._id));
                            } else {
                              alert("Failed to delete service");
                            }
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
