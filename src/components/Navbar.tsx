import { useState, useEffect, useRef } from "react";
import { useScroll } from "framer-motion";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../auth/AuthProvider";

function Navbar() {
  const { scrollY } = useScroll();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [roles, setRoles] = useState<string[] | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    return scrollY.on("change", (v) => setScrolled(v > 50));
  }, [scrollY]);

  useEffect(() => {
    if (!user?.id) {
      if (!loading) { setRoles(null); setAvatarUrl(null); setNotifications([]); }
      return;
    }
    const uid = user.id;

    const fetchProfile = async () => {
      const { data } = await supabase.from("profiles").select("role, roles, avatar_url").eq("id", uid).maybeSingle();
      const r: string[] = data?.roles ?? (data?.role ? [data.role] : []);
      setRoles(r.length ? r : null);
      setAvatarUrl(data?.avatar_url ?? null);
    };

    const fetchNotifs = async () => {
      const { data } = await supabase.from("notifications").select("id, title, body, read, created_at, link").eq("user_id", uid).order("created_at", { ascending: false }).limit(15);
      setNotifications(data ?? []);
    };

    fetchProfile().catch(() => { setRoles(null); setAvatarUrl(null); });
    fetchNotifs();

    const channel = supabase.channel("navbar-notifs")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${uid}` }, fetchNotifs)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, loading]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleBellClick = async () => {
    const opening = !notifOpen;
    setNotifOpen(opening);
    if (opening && unreadCount > 0 && user?.id) {
      await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const timeAgo = (d: string) => {
    const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
    if (m < 1) return "now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  const isHome = location.pathname === "/";
  const isTutor = roles?.includes("tutor");
  const isMaster = roles?.includes("master");
  const isLeadership = roles?.includes("leadership");

  const navStyle: React.CSSProperties = scrolled
    ? { background: "rgba(12, 11, 8, 0.92)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", borderBottom: "1px solid rgba(237, 224, 196, 0.08)" }
    : { background: "transparent" };

  const DashMenu = ({ items }: { items: { label: string; to: string }[] }) => (
    <div className="group relative">
      <button className="annotation hover:opacity-100 transition-opacity" style={{ opacity: 0.45 }}>
        Dashboard ▾
      </button>
      <div
        className="absolute left-1/2 -translate-x-1/2 mt-3 hidden group-hover:block py-2 min-w-[200px] z-50"
        style={{ background: "rgba(13, 11, 8, 0.97)", border: "1px solid rgba(237,224,196,0.09)", backdropFilter: "blur(20px)" }}
      >
        {items.map((item) => (
          <Link key={item.to} to={item.to}
            className="block px-5 py-3 annotation hover:opacity-100 transition-opacity"
            style={{ opacity: 0.45 }}>
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-500"
      style={navStyle}
    >
      <div className="flex items-center justify-between px-8 md:px-14 h-16">

        {/* Logo */}
        <Link to="/" className="font-playfair font-bold text-xl" style={{ color: "#ede0c4" }}>
          SM<span className="italic" style={{ color: "#c9943a" }}>.</span>
        </Link>

        {/* Nav links — center */}
        <ul className="hidden md:flex items-center gap-10">
          {[{ label: "Home", to: "/" }, { label: "About", to: "/about" }, { label: "Contact", to: "/contact" }].map(({ label, to }) => (
            <li key={label}>
              <Link
                to={to}
                className="annotation transition-opacity"
                style={{ opacity: location.pathname === to ? 0.9 : 0.38 }}
              >
                {label}
              </Link>
            </li>
          ))}
          {user && (
            <li>
              {isMaster ? (
                <DashMenu items={[
                  { label: "Master Dashboard",     to: "/masterdashboard" },
                  { label: "Tutor Dashboard",      to: "/tutordashboard" },
                  { label: "Leadership Dashboard", to: "/leadership" },
                  { label: "Student Dashboard",    to: "/studentdashboard" },
                ]} />
              ) : isLeadership ? (
                <DashMenu items={[
                  { label: "Leadership Dashboard", to: "/leadership" },
                  ...(isTutor ? [{ label: "Tutor Dashboard", to: "/tutordashboard" }] : []),
                ]} />
              ) : isTutor ? (
                <Link to="/tutordashboard" className="annotation transition-opacity" style={{ opacity: 0.38 }}>Dashboard</Link>
              ) : (
                <Link to="/studentdashboard" className="annotation transition-opacity" style={{ opacity: 0.38 }}>Dashboard</Link>
              )}
            </li>
          )}
        </ul>

        {/* Right actions */}
        <div className="flex items-center gap-4">

          {/* Notification bell */}
          {user && (
            <div ref={notifRef} className="relative">
              <button onClick={handleBellClick} className="relative p-2 opacity-40 hover:opacity-80 transition-opacity" aria-label="Notifications">
                <svg className="w-4 h-4" fill="none" stroke="#ede0c4" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 text-[8px] w-3.5 h-3.5 flex items-center justify-center rounded-full font-black leading-none"
                    style={{ background: "#c9943a", color: "#0c0b08" }}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 z-50 overflow-hidden"
                  style={{ background: "rgba(13,11,8,0.98)", border: "1px solid rgba(237,224,196,0.09)", backdropFilter: "blur(20px)" }}>
                  <div className="px-5 py-4 border-b" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
                    <p className="annotation">Notifications</p>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y" style={{ borderColor: "rgba(237,224,196,0.06)" }}>
                    {notifications.length === 0 ? (
                      <p className="p-6 annotation text-center" style={{ opacity: 0.35 }}>No notifications yet</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="px-5 py-4"
                          style={{ background: n.read ? "transparent" : "rgba(201,148,58,0.05)" }}>
                          <p className="text-sm font-bold" style={{ color: "#ede0c4" }}>{n.title}</p>
                          <p className="text-xs mt-1 leading-relaxed" style={{ color: "#7a6e5f" }}>{n.body}</p>
                          <p className="annotation mt-2" style={{ opacity: 0.28 }}>{timeAgo(n.created_at)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="flex items-center gap-3">
              <Link to="/profile">
                <img src={avatarUrl ?? "/default-avatar.png"} alt="avatar"
                  className="w-7 h-7 rounded-full object-cover"
                  style={{ border: "1px solid rgba(237,224,196,0.15)" }} />
              </Link>
              <button onClick={handleSignOut}
                className="annotation opacity-35 hover:opacity-70 transition-opacity">
                Sign out
              </button>
            </div>
          ) : (
            <Link to={isHome ? "/signup" : "/login"}>
              <button
                className="px-5 py-2 font-black text-[9px] uppercase tracking-[0.3em] transition-opacity hover:opacity-85"
                style={{ background: "#c9943a", color: "#0c0b08" }}
              >
                {isHome ? "Start now" : "Sign in"}
              </button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
