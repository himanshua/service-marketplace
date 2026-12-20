"use client";
import Link from "next/link";
import { signOut, signIn } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { clearBrowserAheadTerraAuth, getBrowserAheadTerraJwt } from "../../lib/cmsEndpoints";

const ROOT_HOME_URL = "https://aheadterra.com/";
const BLOG_URL = "https://aheadterra.com/blog";
const CROSS_SUBDOMAIN_PATH_PREFIXES = [
  "/astrobhai", "/tarot", "/planetpulse", "/how-to-order", "/chat", "/nebulahoroscope",
  "/web-development", "/real-estate", "/tax-consultant", "/travel-home", "/travel", "/travel-guide",
  "/taj-mahal-agra-from-lucknow", "/travel-partner", "/hotels", "/cab", "/security", "/standards",
  "/privacy", "/terms", "/services", "/gochara-transit",
];

function requiresFullPageNavigation(href) {
  try {
    const url = new URL(href, ROOT_HOME_URL);
    if (url.hostname !== "aheadterra.com" && url.hostname !== "www.aheadterra.com") return true;
    const pathname = url.pathname;
    return CROSS_SUBDOMAIN_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  } catch {
    return false;
  }
}

export default function NavBar() {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [openDrawerSection, setOpenDrawerSection] = useState("quick");
  const [searchQuery, setSearchQuery] = useState("");
  const navMenuRef = useRef(null);

  const mainMenus = [
    {
      key: "astrology",
      label: "Astrology & Tarot Readings",
      items: [
        { label: "Astro Home", href: "https://astro.aheadterra.com/" },
        { label: "Astrobhai", href: "/astrobhai" },
        { label: "Himanshu Fiverr Seller Astrologer", href: "/himanshu-fiverr-seller-astrologer" },
        { label: "Pick a Card Tarot", href: "/tarot" },
        { label: "Your 2026 Focus", href: "/planetpulse" },
        { label: "How to Order", href: "https://astro.aheadterra.com/how-to-order" },
        { label: "Live Chat Services", href: "/chat" },
        { label: "Marketplace Services", href: "/services", guarded: true },
      ],
    },
    {
      key: "webdev",
      label: "Full Stack Web Development",
      items: [{ label: "Web Development", href: "/web-development" }],
    },
    {
      key: "realestate",
      label: "Real Estate",
      items: [
        { label: "Real Estate Solutions", href: "/real-estate" },
        { label: "Real Estate Canva Templates", href: "/realtor-templates" },
      ],
    },
    {
      key: "travel",
      label: "Tour and Travel",
      items: [
        { label: "Travel Home", href: "/travel-home?src=nav_travel_home" },
        { label: "Explore Destinations", href: "/destinations?src=nav_destinations" },
        { label: "Pan-India & Nepal Private Guide", href: "/travel-home?src=nav_private_guide#personal-travel-host" },
        { label: "AI Trip & Cost Planner", href: "/travel-home?src=nav_ai_planner#ai-trip-planner" },
        { label: "Travel Services", href: "/travel?src=nav_travel_services" },
        { label: "Complete Travel Guide", href: "/travel-guide?src=nav_travel_guide" },
        {
          label: "Taj Mahal & Agra from Lucknow",
          href: "/taj-mahal-agra-from-lucknow?src=nav_taj_agra",
        },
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
        { label: "CCTV Camera Installation", href: "/cctv-camera-installation" },
        { label: "Acrylic LED & ACP Products", href: "/acrylic-led-acp" },
        { label: "Print Store", href: "/print" },
        { label: "Printing and Plotting", href: "/printing-services" },
        { label: "Furniture and Carpentry", href: "/furniture-services" },
        { label: "All Services", href: "/services", guarded: true },
        { label: "Share Pages", href: "/share" },
        { label: "Card Payment", href: "/pay/checkout" },
      ],
    },
  ];

  useEffect(() => {
    let token = "";
    try {
      if (typeof localStorage !== "undefined") {
        token = getBrowserAheadTerraJwt(window);
      }
    } catch (_storageError) {
      token = "";
    }

    if (token) {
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
    if (typeof window === "undefined") return;
    const handler = () => {
      try {
        const token = getBrowserAheadTerraJwt(window);
        if (!token) setUser(null);
      } catch (_storageError) {
        setUser(null);
      }
    };
    try {
      window.addEventListener("storage", handler);
      window.addEventListener("aheadterra:auth-changed", handler);
      return () => {
        window.removeEventListener("storage", handler);
        window.removeEventListener("aheadterra:auth-changed", handler);
      };
    } catch (_listenerError) {
      return;
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleOutsideClick = (event) => {
      try {
        if (!navMenuRef.current?.contains(event.target)) {
          setOpenDropdown(null);
        }
      } catch (_outsideClickError) {
        setOpenDropdown(null);
      }
    };
    try {
      document.addEventListener("mousedown", handleOutsideClick);
      return () => document.removeEventListener("mousedown", handleOutsideClick);
    } catch (_listenerError) {
      return;
    }
  }, []);

  const handleGuardedNavigation = (href) => {
    if (!user) {
      setShowAuthPrompt(true);
      return;
    }
    try {
      if (typeof window !== "undefined") window.location.href = href;
    } catch (_navigationError) {
      // Keep the menu usable if location assignment is restricted.
    }
  };

  const navigateRootHome = (event) => {
    event?.preventDefault?.();
    setOpenDropdown(null);
    setMenuOpen(false);
    try {
      if (typeof window !== "undefined") window.location.assign(ROOT_HOME_URL);
    } catch (_navigationError) {
      // Restricted browser sandboxes may deny location assignment.
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const value = searchQuery.trim();
    const normalized = value.toLowerCase();
    setOpenDropdown(null);
    setMenuOpen(false);

    if (!value) {
      try {
        if (typeof window !== "undefined") window.location.assign(ROOT_HOME_URL);
      } catch (_navigationError) {
        // Keep the search form usable if navigation is restricted.
      }
      return;
    }

    const directMatches = [
      {
        test: (query) => query === "astrobhai" || query.includes("astro bhai"),
        url: "https://astro.aheadterra.com/astrobhai",
      },
      {
        test: (query) => query.includes("planetpulse") || query.includes("focus"),
        url: "https://astro.aheadterra.com/planetpulse",
      },
      {
        test: (query) => query.includes("tarot"),
        url: "https://astro.aheadterra.com/tarot",
      },
      {
        test: (query) => query.includes("services") || query.includes("marketplace"),
        url: "https://others.aheadterra.com/services",
      },
      {
        test: (query) => query.includes("chat"),
        url: "https://others.aheadterra.com/chat",
      },
    ];

    const match = directMatches.find((item) => item.test(normalized));
    if (match) {
      try {
        if (typeof window !== "undefined") window.location.assign(match.url);
      } catch (_navigationError) {
        // Keep the menu usable if location assignment is restricted.
      }
      return;
    }

    const searchUrl = new URL("https://www.google.com/search");
    const scope = "site:aheadterra.com OR site:astro.aheadterra.com OR site:others.aheadterra.com";
    searchUrl.searchParams.set("q", `${value} ${scope}`);
    try {
      if (typeof window !== "undefined") window.location.assign(searchUrl.toString());
    } catch (_navigationError) {
      // Restricted browser sandboxes may deny location assignment.
    }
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

    const onClick = () => {
      setOpenDropdown(null);
      setMenuOpen(false);
    };

    if (requiresFullPageNavigation(item.href)) {
      return <a key={item.label} href={item.href} className="nav-sub-link" onClick={onClick}>{item.label}</a>;
    }

    return <Link key={item.label} href={item.href} prefetch={false} className="nav-sub-link" onClick={onClick}>{item.label}</Link>;
  };

  const renderDrawerItem = (item) => {
    if (item.guarded) {
      return (
        <button
          key={item.label}
          className="nav-drawer-link"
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

    const onClick = () => {
      setOpenDropdown(null);
      setMenuOpen(false);
    };

    if (requiresFullPageNavigation(item.href)) {
      return <a key={item.label} href={item.href} className="nav-drawer-link" onClick={onClick}>{item.label}</a>;
    }

    return <Link key={item.label} href={item.href} prefetch={false} className="nav-drawer-link" onClick={onClick}>{item.label}</Link>;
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
          flexDirection: "column",
          gap: 8,
          padding: "10px 14px 8px",
          borderBottom: "1px solid rgba(186, 230, 253, 0.68)",
          background: "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(240,249,255,0.95) 100%)",
          boxShadow: "0 10px 24px rgba(15, 23, 42, 0.14)",
          backdropFilter: "blur(6px)",
        }}
      >
        <div className="nav-top-row">
          <a
            href={ROOT_HOME_URL}
            onClick={navigateRootHome}
            className="nav-brand"
          >
            <span className="nav-brand-dot" aria-hidden="true" />
            <img
              src="/images/Ganesha1.JPG"
              alt="Lord Ganesha"
              width={40}
              height={40}
              loading="eager"
              className="nav-brand-image"
            />
            <span className="nav-brand-text">TERRA</span>
          </a>

          <form className="nav-search-form" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search across AheadTerra sites"
              aria-label="Search"
              className="nav-search-input"
            />
            <button type="submit" className="nav-search-btn">
              Search
            </button>
          </form>

          <div className="nav-auth-group">
            {user ? (
              <>
                <span className="nav-user-chip">Hello, {user.name || "User"}</span>
                {user.role === "useradmin" ? <Link href="/admin/blog" className="nav-login-link">Manage Blog</Link> : null}
                <Link href="/profile" className="nav-login-link">
                  Dashboard
                </Link>
                <button
                  className="nav-logout-btn"
                  onClick={async () => {
                    setMenuOpen(false);
                    setOpenDropdown(null);
                    try {
                      if (typeof localStorage !== "undefined") {
                        clearBrowserAheadTerraAuth(window);
                      }
                    } catch (_storageError) {}
                    try {
                      await signOut({ redirect: false });
                    } catch (_signOutError) {}
                    try {
                      if (typeof window !== "undefined") window.location.href = ROOT_HOME_URL;
                    } catch (_navigationError) {}
                  }}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <a href="mailto:himanshu@aheadterra.com" className="nav-email-link">
                  Email Himanshu
                </a>
                <Link href="/login" className="nav-login-link">
                  Login
                </Link>
                <Link href="/signup" className="nav-signup-link">
                  Signup
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="nav-mobile-auth-row">
          {user ? (
            <>
              {user.role === "useradmin" ? <Link href="/admin/blog" className="nav-mobile-auth-link" onClick={() => setMenuOpen(false)}>Manage Blog</Link> : null}
              <Link href="/profile" className="nav-mobile-auth-link" onClick={() => setMenuOpen(false)}>
                Dashboard
              </Link>
              <button
                className="nav-mobile-auth-btn"
                onClick={async () => {
                  setMenuOpen(false);
                  setOpenDropdown(null);
                  try {
                    if (typeof localStorage !== "undefined") {
                      clearBrowserAheadTerraAuth(window);
                    }
                  } catch (_storageError) {}
                  try {
                    await signOut({ redirect: false });
                  } catch (_signOutError) {}
                  try {
                    if (typeof window !== "undefined") window.location.href = ROOT_HOME_URL;
                  } catch (_navigationError) {}
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <a href="mailto:himanshu@aheadterra.com" className="nav-mobile-auth-link">
                Email Himanshu
              </a>
              <Link href="/login" className="nav-mobile-auth-link" onClick={() => setMenuOpen(false)}>
                Login
              </Link>
              <Link href="/signup" className="nav-mobile-auth-pill" onClick={() => setMenuOpen(false)}>
                Signup
              </Link>
            </>
          )}
        </div>

        <div ref={navMenuRef} className="nav-bottom-row">
          <button
            className="nav-all-btn"
            onClick={() => {
              setMenuOpen((open) => !open);
              setOpenDropdown(null);
            }}
            aria-label={menuOpen ? "Close all menu" : "Open all menu"}
          >
            <span className="nav-all-icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>{menuOpen ? "Close" : "All"}</span>
          </button>

          <div className="nav-main-list">
            <a href={ROOT_HOME_URL} className="nav-home-link" onClick={navigateRootHome}>
              Home
            </a>
            <a href={BLOG_URL} className={`nav-home-link ${pathname === "/blog" ? "nav-blog-active" : ""}`} aria-current={pathname === "/blog" ? "page" : undefined}>
              Blog
            </a>

            {mainMenus.map((menu) => {
              const isOpen = openDropdown === menu.key;
              return (
                <div key={menu.key} className="nav-dropdown">
                  <button
                    className="nav-main-btn"
                    onClick={() => setOpenDropdown((prev) => (prev === menu.key ? null : menu.key))}
                    aria-expanded={isOpen}
                    aria-label={`${menu.label} submenu`}
                  >
                    {menu.label}
                    <span className="nav-caret">v</span>
                  </button>

                  <div className={`nav-submenu ${isOpen ? "open" : ""}`}>
                    {menu.items.map((item) => renderSubmenuItem(item))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </nav>

      <button
        className={`nav-drawer-backdrop ${menuOpen ? "open" : ""}`}
        aria-label="Close drawer"
        onClick={() => setMenuOpen(false)}
      />

      <aside className={`nav-drawer ${menuOpen ? "open" : ""}`} aria-hidden={!menuOpen}>
        <div className="nav-drawer-head">
          <strong>{user ? `Hello, ${user.name || "User"}` : "Hello, sign in"}</strong>
          <button
            className="nav-drawer-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close drawer"
          >
            X
          </button>
        </div>
        <div className="nav-drawer-body">
          <section className="nav-drawer-section">
            <button
              className="nav-drawer-toggle"
              onClick={() => setOpenDrawerSection((prev) => (prev === "quick" ? "" : "quick"))}
              aria-expanded={openDrawerSection === "quick"}
            >
              <span className="nav-drawer-title">Quick Links</span>
              <span className={`nav-drawer-chevron ${openDrawerSection === "quick" ? "open" : ""}`}>
                &gt;
              </span>
            </button>
            <div className={`nav-drawer-links ${openDrawerSection === "quick" ? "open" : ""}`}>
              <a href={ROOT_HOME_URL} className="nav-drawer-link" onClick={navigateRootHome}>
                Home
              </a>
              <a href="/services" className="nav-drawer-link" onClick={() => setMenuOpen(false)}>
                All Services
              </a>
              <a href={BLOG_URL} className={`nav-drawer-link ${pathname === "/blog" ? "nav-blog-active" : ""}`} aria-current={pathname === "/blog" ? "page" : undefined} onClick={() => setMenuOpen(false)}>
                Blog
              </a>
            </div>
          </section>

          {mainMenus.map((menu) => (
            <section key={menu.key} className="nav-drawer-section">
              <button
                className="nav-drawer-toggle"
                onClick={() => setOpenDrawerSection((prev) => (prev === menu.key ? "" : menu.key))}
                aria-expanded={openDrawerSection === menu.key}
              >
                <span className="nav-drawer-title">{menu.label}</span>
                <span className={`nav-drawer-chevron ${openDrawerSection === menu.key ? "open" : ""}`}>
                  &gt;
                </span>
              </button>
              <div className={`nav-drawer-links ${openDrawerSection === menu.key ? "open" : ""}`}>
                {menu.items.map((item) => renderDrawerItem(item))}
              </div>
            </section>
          ))}
        </div>
      </aside>

      <style
        dangerouslySetInnerHTML={{
          __html: `
            .nav-top-row {
              display: flex;
              align-items: center;
              gap: 14px;
            }

            .nav-brand {
              display: inline-flex;
              align-items: center;
              gap: 10px;
              text-decoration: none;
              color: #0b1f3a;
              flex-shrink: 0;
            }

            .nav-brand-dot {
              width: 28px;
              height: 28px;
              border-radius: 50%;
              background: radial-gradient(circle at 30% 30%, #fde68a 0%, #f59e0b 55%, #d97706 100%);
              box-shadow: 0 6px 14px rgba(245, 158, 11, 0.32);
              flex: 0 0 auto;
            }

            .nav-brand-image {
              width: 36px;
              height: 36px;
              border-radius: 50%;
              object-fit: cover;
              border: 1px solid #e2e8f0;
              box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
            }

            .nav-brand-text {
              font-size: 1.05rem;
              font-weight: 800;
              letter-spacing: 0.16em;
            }

            .nav-search-form {
              display: flex;
              align-items: center;
              gap: 8px;
              flex: 1;
              min-width: 220px;
              max-width: 820px;
            }

            .nav-search-input {
              flex: 1;
              min-width: 0;
              height: 40px;
              border: 1px solid #c7d2fe;
              border-radius: 999px;
              padding: 0 14px;
              font-size: 0.95rem;
              color: #0f172a;
              background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
            }

            .nav-search-input:focus {
              outline: none;
              border-color: #1d4ed8;
              box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14);
            }

            .nav-search-btn {
              height: 40px;
              border: none;
              border-radius: 999px;
              background: linear-gradient(135deg, #0d6f7f 0%, #1e40af 100%);
              color: #fff;
              padding: 0 16px;
              font-size: 0.9rem;
              font-weight: 700;
              cursor: pointer;
            }

            .nav-search-btn:hover,
            .nav-search-btn:focus-visible {
              filter: saturate(1.08);
              outline: none;
            }

            .nav-auth-group {
              display: inline-flex;
              align-items: center;
              gap: 8px;
              flex-shrink: 0;
            }

            .nav-user-chip {
              color: #334155;
              font-size: 0.9rem;
              font-weight: 700;
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 999px;
              padding: 6px 10px;
              max-width: 180px;
              overflow: hidden;
              white-space: nowrap;
              text-overflow: ellipsis;
            }

            .nav-email-link,
            .nav-login-link {
              text-decoration: none;
              color: #334155;
              font-size: 0.92rem;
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

            .nav-signup-link,
            .nav-logout-btn {
              text-decoration: none;
              color: #fff;
              background: linear-gradient(135deg, #0d6f7f 0%, #1e40af 100%);
              padding: 8px 14px;
              border-radius: 999px;
              font-size: 0.9rem;
              font-weight: 700;
              text-align: center;
              border: 1px solid #1e3a8a;
              cursor: pointer;
            }

            .nav-signup-link:hover,
            .nav-signup-link:focus-visible,
            .nav-logout-btn:hover,
            .nav-logout-btn:focus-visible {
              filter: saturate(1.08);
              outline: none;
            }

            .nav-bottom-row {
              display: flex;
              box-sizing: border-box;
              align-items: center;
              gap: 10px;
              width: 100%;
              padding: 4px 0;
              background: linear-gradient(135deg, #10243a 0%, #12365a 55%, #0f766e 100%);
              overflow: visible;
              border-radius: 10px;
            }

            .nav-mobile-auth-row {
              display: none;
            }

            .nav-all-btn {
              height: 36px;
              border: 1px solid transparent;
              border-radius: 4px;
              padding: 0 10px;
              background: transparent;
              color: #ffffff;
              font-size: 0.9rem;
              font-weight: 800;
              cursor: pointer;
              display: inline-flex;
              align-items: center;
              gap: 8px;
              white-space: nowrap;
            }

            .nav-all-icon {
              display: inline-flex;
              flex-direction: column;
              justify-content: center;
              gap: 3px;
              width: 14px;
              height: 14px;
              flex-shrink: 0;
            }

            .nav-all-icon span {
              display: block;
              width: 14px;
              height: 2px;
              border-radius: 2px;
              background: #ffffff;
            }

            .nav-all-btn:hover,
            .nav-all-btn:focus-visible {
              border-color: #ffffff;
              outline: none;
            }

            .nav-main-list {
              display: flex;
              align-items: center;
              gap: 4px;
              flex-wrap: nowrap;
              min-width: 0;
              overflow: visible;
            }

            .nav-dropdown {
              position: relative;
              flex-shrink: 0;
            }

            .nav-home-link {
              text-decoration: none;
              color: #ffffff;
              font-size: 0.94rem;
              font-weight: 600;
              border: 1px solid transparent;
              border-radius: 4px;
              padding: 7px 10px;
              background: transparent;
              white-space: nowrap;
              flex-shrink: 0;
            }
            .nav-home-link.nav-blog-active {
              color: #fff;
              background: #0f766e;
              font-weight: 800;
            }
            .nav-drawer-link.nav-blog-active {
              color: #0f766e;
              font-weight: 800;
            }

            .nav-home-link:hover,
            .nav-home-link:focus-visible {
              border-color: #ffffff;
              outline: none;
            }

            .nav-main-btn {
              background: transparent;
              border: 1px solid transparent;
              border-radius: 4px;
              color: #ffffff;
              font-size: 0.93rem;
              font-weight: 600;
              padding: 7px 10px;
              cursor: pointer;
              display: inline-flex;
              align-items: center;
              gap: 4px;
              white-space: nowrap;
            }

            .nav-main-btn:hover,
            .nav-main-btn:focus-visible {
              border-color: #ffffff;
              outline: none;
            }

            .nav-caret {
              font-size: 10px;
              line-height: 1;
              color: #e2e8f0;
            }

            .nav-submenu {
              position: absolute;
              top: calc(100% + 8px);
              left: 0;
              min-width: 280px;
              background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
              border: 1px solid #c7d2fe;
              border-radius: 12px;
              box-shadow: 0 12px 26px rgba(15, 23, 42, 0.14);
              padding: 8px;
              display: none;
              z-index: 140;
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

            .nav-drawer-backdrop {
              position: fixed;
              inset: 0;
              border: 0;
              margin: 0;
              padding: 0;
              background: rgba(15, 23, 42, 0.3);
              z-index: 160;
              opacity: 0;
              pointer-events: none;
              transition: opacity 180ms ease;
            }

            .nav-drawer-backdrop.open {
              opacity: 1;
              pointer-events: auto;
            }

            .nav-drawer {
              position: fixed;
              top: 0;
              left: 0;
              height: 100dvh;
              width: min(360px, 92vw);
              background: #fff;
              z-index: 170;
              box-shadow: 18px 0 40px rgba(15, 23, 42, 0.25);
              transform: translateX(-101%);
              transition: transform 220ms ease;
              display: flex;
              flex-direction: column;
            }

            .nav-drawer.open {
              transform: translateX(0);
            }

            .nav-drawer-head {
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 14px 14px 12px;
              border-bottom: 1px solid #e2e8f0;
              background: #f8fafc;
              color: #0f172a;
              font-size: 1rem;
            }

            .nav-drawer-close {
              border: 0;
              background: transparent;
              color: #1f2937;
              font-size: 1.6rem;
              line-height: 1;
              cursor: pointer;
            }

            .nav-drawer-body {
              flex: 1;
              overflow-y: auto;
              padding: 10px 12px 18px;
            }

            .nav-drawer-section {
              padding: 10px 4px;
              border-bottom: 1px solid #eef2f7;
            }

            .nav-drawer-title {
              margin: 0;
              font-size: 0.84rem;
              font-weight: 800;
              letter-spacing: 0.04em;
              text-transform: uppercase;
              color: #475569;
            }

            .nav-drawer-toggle {
              width: 100%;
              border: 0;
              background: transparent;
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 0;
              cursor: pointer;
            }

            .nav-drawer-chevron {
              color: #64748b;
              font-size: 1rem;
              font-weight: 700;
              transform: rotate(0deg);
              transition: transform 180ms ease;
            }

            .nav-drawer-chevron.open {
              transform: rotate(90deg);
            }

            .nav-drawer-links {
              display: none;
              flex-direction: column;
              gap: 2px;
              margin-top: 8px;
            }

            .nav-drawer-links.open {
              display: flex;
            }

            .nav-drawer-link {
              border: 0;
              background: transparent;
              text-decoration: none;
              color: #0f172a;
              text-align: left;
              font-size: 0.93rem;
              font-weight: 600;
              border-radius: 8px;
              padding: 9px 10px;
              cursor: pointer;
            }

            .nav-drawer-link:hover,
            .nav-drawer-link:focus-visible {
              background: #f1f5f9;
              outline: none;
            }

            @media (max-width: 980px) {
              .nav-top-row {
                flex-wrap: wrap;
              }

              .nav-search-form {
                order: 3;
                width: 100%;
                max-width: none;
              }

              .nav-auth-group {
                margin-left: auto;
              }
            }

            @media (max-width: 900px) {
              .nav-auth-group {
                display: none;
              }

              .nav-mobile-auth-row {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
                padding: 2px 0 0;
              }

              .nav-mobile-auth-link,
              .nav-mobile-auth-btn {
                text-decoration: none;
                border: 1px solid #dbe4f0;
                border-radius: 8px;
                background: #ffffff;
                color: #0f172a;
                font-size: 0.88rem;
                font-weight: 700;
                padding: 7px 10px;
              }

              .nav-mobile-auth-btn {
                cursor: pointer;
              }

              .nav-mobile-auth-pill {
                text-decoration: none;
                border: 1px solid #0f172a;
                border-radius: 999px;
                background: #0f172a;
                color: #ffffff;
                font-size: 0.88rem;
                font-weight: 800;
                padding: 7px 12px;
              }

              .nav-brand-text {
                letter-spacing: 0.11em;
              }

              .nav-bottom-row {
                gap: 8px;
                justify-content: flex-start;
                padding: 6px 10px;
                overflow: visible;
              }

              .nav-bottom-row::-webkit-scrollbar {
                display: none;
              }

              .nav-main-list {
                display: none;
              }

              .nav-main-list::-webkit-scrollbar {
                display: none;
              }

              .nav-all-btn {
                padding: 0 12px;
              }

              .nav-main-btn,
              .nav-home-link {
                font-size: 0.88rem;
                padding: 7px 8px;
              }

              .nav-submenu {
                display: none !important;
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
              <Link href="/signup" onClick={() => setShowAuthPrompt(false)}>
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
