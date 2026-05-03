"use client";
import Link from "next/link";
import { signOut, signIn } from "next-auth/react";
import { useEffect, useRef, useState } from "react";

const ROOT_HOME_URL = "https://aheadterra.com/";

export default function NavBar() {
  const [user, setUser] = useState(null);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [isMobileView, setIsMobileView] = useState(false);
  const navMenuRef = useRef(null);

  const mainMenus = [
    {
      key: "astrology",
      label: "Astrology & Tarot Readings",
      items: [
        { label: "Astro Home", href: "https://astro.aheadterra.com/" },
        { label: "Astrobhai", href: "/astrobhai" },
        { label: "Pick a Card Tarot", href: "/tarot" },
        { label: "Your 2026 Focus", href: "/planetpulse" },
        { label: "How to Order", href: "/how-to-order" },
        { label: "Live Chat Services", href: "/chat" },
        { label: "Marketplace Services", href: "/services", guarded: true },
      ],
    },
    {
      key: "webdev",
      label: "Full Stack Web Development",
      items: [
        { label: "Web Development", href: "/web-development" },
      ],
    },
    {
      key: "realestate",
      label: "Real Estate",
      items: [
        { label: "Real Estate Solutions", href: "/real-estate" },
      ],
    },
    {
      key: "travel",
      label: "Tour and Travel",
      items: [
        { label: "Travel Home", href: "/travel-home?src=nav_travel_home" },
        { label: "Travel Services", href: "/travel?src=nav_travel_services" },
        { label: "Complete Travel Guide", href: "/travel-guide?src=nav_travel_guide" },
        { label: "Taj Mahal & Agra from Lucknow", href: "/taj-mahal-agra-from-lucknow?src=nav_taj_agra" },
        { label: "Become a Travel Partner", href: "/travel-partner?src=nav_travel_partner" },
        { label: "Cab Booking", href: "/cab?src=nav_cab" },
        { label: "Property & Hotels", href: "/hotels?src=nav_hotels" },
        {
          label: "GoWithGuide: Lucknow Evening Food Crawl",
          href: "https://gowithguide.com/india/tour/lucknow-lucknow-evening-food-crawl-chowk-to-aminabad-22837",
        },
        {
          label: "GoWithGuide Profile",
          href: "https://gowithguide.com/supplier/97371",
        },
      ],
    },
    {
      key: "security",
      label: "Security",
      items: [
        { label: "Security Services", href: "/security" },
        { label: "Standards", href: "/standards" },
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Business & GST", href: "/business-compliance" },
        { label: "Service Disclaimer", href: "/service-disclaimer" },
        { label: "Refund Policy", href: "/refund-policy" },
        { label: "Cancellation Policy", href: "/cancellation-policy" },
        { label: "Terms & Conditions", href: "/terms" },
      ],
    },
    {
      key: "more",
      label: "More Services",
      items: [
        { label: "Tax Consultant Website", href: "/tax-consultant" },
        { label: "All Services", href: "/services", guarded: true },
        { label: "Share Pages", href: "/share" },
        { label: "Card Payment", href: "/pay/checkout" },
      ],
    },
  ];

  useEffect(() => {
    // Check for JWT user in localStorage
    const token = localStorage.getItem("token");
    if (token) {
      // Optionally, fetch user info from your backend
      fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "https://service-marketplace-backend.onrender.com"}/api/auth/me`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )
        .then((res) => res.json())
        .then((data) => {
          if (data.user) setUser(data.user);
        });
    } else {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const handler = () => setUser(localStorage.getItem("token"));
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!navMenuRef.current?.contains(event.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const updateMobile = () => setIsMobileView(media.matches);
    updateMobile();
    media.addEventListener("change", updateMobile);
    return () => media.removeEventListener("change", updateMobile);
  }, []);

  const handleGuardedNavigation = (href) => {
    if (!user) {
      setShowAuthPrompt(true);
      return;
    }
    window.location.href = href;
  };

  const navigateRootHome = (event) => {
    event?.preventDefault?.();
    setOpenDropdown(null);
    setMenuOpen(false);
    window.location.assign(ROOT_HOME_URL);
  };

  const renderSubmenuItem = (item) => {
    if (item.guarded) {
      return (
        <button
          key={item.label}
          className="nav-sub-link"
          onClick={() => {
            handleGuardedNavigation(item.href);
            setOpenDropdown(null);
            setMenuOpen(false);
          }}
        >
          {item.label}
        </button>
      );
    }

    return (
      <Link
        key={item.label}
        href={item.href}
        className="nav-sub-link"
        onClick={() => {
          setOpenDropdown(null);
          setMenuOpen(false);
        }}
      >
        {item.label}
      </Link>
    );
  };

  return (
    <>
      <nav
        id="site-nav"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px",
          borderBottom: "1px solid #e2e8f0",
          background: "#ffffff",
          boxShadow: "0 2px 10px rgba(15, 23, 42, 0.06)",
        }}
      >
        <a
          href={ROOT_HOME_URL}
          onClick={navigateRootHome}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
            color: "#111827",
          }}
        >
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background:
                "radial-gradient(circle at 30% 30%, #fed7aa 0%, #f97316 55%, #c2410c 100%)",
              boxShadow: "0 4px 12px rgba(249, 115, 22, 0.35)",
              flex: "0 0 auto",
            }}
            aria-hidden="true"
          />
          <img
            src="/images/Ganesha1.JPG"
            alt="Lord Ganesha"
            width={40}
            height={40}
            loading="eager"
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              objectFit: "cover",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.16)",
            }}
          />
          <span
            style={{
              fontSize: "1.05rem",
              fontWeight: 800,
              letterSpacing: "0.16em",
            }}
          >
            TERRA
          </span>
        </a>

        <button
          className="navbar-hamburger"
          onClick={() => {
            setMenuOpen((open) => !open);
            setOpenDropdown(null);
          }}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            outline: "none",
            color: "#1f2937",
            fontSize: "1.8rem",
            padding: 8,
            transform: 'translateY(-10px)',
          }}
        >
          {menuOpen ? '\u2715' : '\u2630'}
          {/* × when open, ☰ when closed */}
        </button>

        <div
          ref={navMenuRef}
          className={`navbar-menu nav-menu-shell${menuOpen ? " open" : ""}`}
         >
          {menuOpen && (
            <button
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
              style={{
                position: 'absolute',
                top: 0,
                right: 8,
                background: 'none',
                border: 'none',
                fontSize: '1.6rem',
                cursor: 'pointer',
                color: '#1f2937',
                padding: 6,
                transform: 'translateY(-8px)'
              }}
            >
              ×
            </button>
          )}
          
        
          <div className="nav-main-list">
            <a
              href={ROOT_HOME_URL}
              className="nav-home-link"
              onClick={navigateRootHome}
            >
              Home
            </a>

            {mainMenus.map((menu) => {
              const isOpen = openDropdown === menu.key;
              return (
                <div
                  key={menu.key}
                  className="nav-dropdown"
                >
                  <button
                    className="nav-main-btn"
                    onClick={() => setOpenDropdown((prev) => (prev === menu.key ? null : menu.key))}
                    aria-expanded={isOpen}
                    aria-label={`${menu.label} submenu`}
                  >
                    {menu.label}
                    <span className="nav-caret">▾</span>
                  </button>

                  <div
                    className={`nav-submenu ${isOpen ? "open" : ""}`}
                  >
                    {menu.items.map((item) => renderSubmenuItem(item))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="nav-auth-group">

          {user ? (
            <>
              <span style={{ color: "#6b7280", fontSize: "0.95rem" }}>
                {user.name} ({user.role})
              </span>
              <Link
                href="/profile"
                style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
              </Link>
              {user.role === "useradmin" && (
                <>
                  <Link
                    href="/services/create"
                    style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Create Service
                  </Link>
                  <Link
                    href="/admin/services"
                    style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Admin Services
                  </Link>
                  <Link
                    href="/admin"
                    style={{ textDecoration: "none", color: "#1f2937", width: "100%", padding: "8px 0" }}
                    onClick={() => setMenuOpen(false)}
                  >
                    Admin Dashboard
                  </Link>
                </>
              )}
              <button
                style={{ marginLeft: 16 }}
                onClick={async () => {
                  setMenuOpen(false);
                  setOpenDropdown(null);
                  localStorage.clear();
                  await signOut({ redirect: false });
                  window.location.href = ROOT_HOME_URL;
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <a href="mailto:himanshu@aheadterra.com" className="nav-email-link" onClick={() => setMenuOpen(false)}>
                Email Himanshu
              </a>
              <Link
                href="/login"
                className="nav-login-link"
                onClick={() => setMenuOpen(false)}
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="nav-signup-link"
                onClick={() => setMenuOpen(false)}
              >
                Signup
              </Link>
            </>
          )}
          </div>
        </div>
      </nav>

      <style
        dangerouslySetInnerHTML={{
          __html: `
            .nav-menu-shell {
              gap: 14px !important;
              width: 100%;
              justify-content: space-between;
            }

            .nav-main-list {
              display: flex;
              align-items: center;
              gap: 4px;
              flex-wrap: nowrap;
              min-width: 0;
            }

            .nav-dropdown {
              position: relative;
              flex-shrink: 0;
            }

            .nav-home-link {
              text-decoration: none;
              color: #0f172a;
              font-size: 0.98rem;
              font-weight: 700;
              border: 1px solid #cbd5e1;
              border-radius: 10px;
              padding: 7px 11px;
              background: #f8fafc;
              white-space: nowrap;
              flex-shrink: 0;
            }

            .nav-home-link:hover,
            .nav-home-link:focus-visible {
              background: #f8fafc;
              outline: none;
            }

            .nav-main-btn {
              background: transparent;
              border: 1px solid transparent;
              border-radius: 8px;
              color: #0f172a;
              font-size: 0.97rem;
              font-weight: 700;
              padding: 7px 9px;
              cursor: pointer;
              display: inline-flex;
              align-items: center;
              gap: 4px;
              white-space: nowrap;
            }

            .nav-main-btn:hover,
            .nav-main-btn:focus-visible {
              background: #f1f5f9;
              border-color: #cbd5e1;
              outline: none;
            }

            .nav-caret {
              font-size: 10px;
              line-height: 1;
              color: #64748b;
            }

            .nav-submenu {
              position: absolute;
              top: calc(100% + 8px);
              left: 0;
              min-width: 280px;
              background: #fff;
              border: 1px solid #dbe4ef;
              border-radius: 12px;
              box-shadow: 0 12px 26px rgba(15, 23, 42, 0.14);
              padding: 8px;
              display: none;
              z-index: 200;
            }

            .nav-submenu.open {
              display: flex;
              flex-direction: column;
              gap: 2px;
            }

            .nav-sub-link {
              text-decoration: none;
              color: #0f172a;
              width: 100%;
              padding: 9px 11px;
              border-radius: 8px;
              text-align: left;
              border: none;
              background: transparent;
              font-size: 0.92rem;
              font-weight: 600;
              cursor: pointer;
            }

            .nav-sub-link:hover,
            .nav-sub-link:focus-visible {
              background: #f1f5f9;
              outline: none;
            }

            .nav-auth-group {
              display: inline-flex;
              align-items: center;
              gap: 8px;
              flex-shrink: 0;
            }

            .nav-email-link,
            .nav-login-link {
              text-decoration: none;
              color: #334155;
              font-size: 0.95rem;
              font-weight: 600;
              padding: 7px 8px;
              border-radius: 8px;
            }

            .nav-email-link:hover,
            .nav-email-link:focus-visible,
            .nav-login-link:hover,
            .nav-login-link:focus-visible {
              background: #f1f5f9;
              color: #0f172a;
              outline: none;
            }

            .nav-signup-link {
              text-decoration: none;
              color: #ffffff;
              background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
              padding: 8px 14px;
              border-radius: 999px;
              font-size: 0.92rem;
              font-weight: 700;
              text-align: center;
              border: 1px solid #0f172a;
            }

            .nav-signup-link:hover,
            .nav-signup-link:focus-visible {
              background: #0b1220;
              outline: none;
            }

            @media (max-width: 700px) {
              .nav-menu-shell.open {
                gap: 0 !important;
              }

              .nav-main-list {
                width: 100%;
                flex-direction: column;
                align-items: stretch;
                gap: 0;
              }

              .nav-dropdown {
                width: 100%;
                border-bottom: 1px solid #eef2f7;
                padding: 6px 0;
              }

              .nav-home-link {
                width: 100%;
                box-sizing: border-box;
                border: none;
                border-bottom: 1px solid #eef2f7;
                border-radius: 0;
                padding: 10px 4px;
              }

              .nav-main-btn {
                width: 100%;
                justify-content: space-between;
                border: none;
                border-radius: 8px;
              }

              .nav-submenu,
              .nav-submenu.open {
                position: static;
                min-width: 0;
                box-shadow: none;
                border: none;
                background: transparent;
                padding: 0 0 0 10px;
                margin-top: 4px;
                display: none;
              }

              .nav-submenu.open {
                display: flex;
              }

              .nav-auth-group {
                width: 100%;
                display: flex;
                flex-direction: column;
                align-items: stretch;
                gap: 4px;
                padding-top: 8px;
              }

              .nav-email-link,
              .nav-login-link,
              .nav-signup-link {
                width: 100%;
                box-sizing: border-box;
                text-align: left;
              }

              .nav-signup-link {
                text-align: center;
              }
            }
          `,
        }}
      />
      {showAuthPrompt && (
        <div className="auth-modal-backdrop">
          <div className="auth-modal">
            <p
              style={{
                fontWeight: 600,
                fontSize: "1.2rem",
                marginBottom: 20,
              }}
            >
              Please sign up or log in to access services.
            </p>
            <div
              style={{
                display: "flex",
                gap: 12,
                marginBottom: 12,
                justifyContent: "center",
              }}
            >
              <Link
                href={{ pathname: "/login", query: { redirect: "services" } }}
                onClick={() => setShowAuthPrompt(false)}
              >
                <button className="profile-btn profile-btn-outline">Log in</button>
              </Link>
              <Link
                href="/signup"
                onClick={() => setShowAuthPrompt(false)}
              >
                <button className="profile-btn profile-btn-outline">Sign up</button>
              </Link>
            </div>
            <div
              style={{
                margin: "18px 0 8px 0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  flex: 1,
                  height: 1,
                  background: "#e0e7ef",
                  marginRight: 10,
                }}
              />
              <span style={{ color: "#888" }}>or</span>
              <div
                style={{
                  flex: 1,
                  height: 1,
                  background: "#e0e7ef",
                  marginLeft: 10,
                }}
              />
            </div>
            <button
              className="profile-btn profile-btn-google-blue"
              style={{ width: "100%", maxWidth: 350, marginBottom: 18 }}
              onClick={() => {
                setShowAuthPrompt(false);
                signIn("google", { callbackUrl: "/services" });
              }}
            >
              <img
                src="https://developers.google.com/identity/images/g-logo.png"
                alt="Google logo"
                className="profile-google-logo"
              />
              Continue with Google
            </button>
            <button
              className="profile-btn"
              style={{ background: "#eee", color: "#333" }}
              onClick={() => setShowAuthPrompt(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}