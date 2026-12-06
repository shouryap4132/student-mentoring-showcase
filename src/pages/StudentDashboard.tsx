import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";
import { useAuth } from "../auth/AuthProvider";
import MyLearning from "../features/student/MyLearning";
import FindTutor from "../features/student/FindTutor";
import StudyMaterials from "../features/student/StudyMaterials";
import ProgressTracking from "../features/student/ProgressTracking";
import SessionHistory from "../features/student/SessionHistory";
import StudentSettings from "../features/student/StudentSettings";
import AnnouncementsView from "../features/shared/AnnouncementsView";
import Messaging from "../components/Messaging";

const SIDEBAR_ITEMS = [
  { key: "learning",  label: "My Learning" },
  { key: "tutors",    label: "Find a Tutor" },
  { key: "messages",  label: "Messages" },
  { key: "history",   label: "Session History" },
  { key: "materials", label: "Study Materials" },
  { key: "progress",  label: "Progress Tracking" },
  { key: "notices",   label: "Notices" },
  { key: "settings",  label: "Account Settings" },
];

export default function StudentDashboard() {
  const location = useLocation();
  const [view, setView] = useState("learning");
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const fetchUnreadCount = async (uid: string) => {
    const { data: convos } = await supabase.from("conversations").select("id").or(`participant1_id.eq.${uid},participant2_id.eq.${uid}`);
    if (!convos?.length) { setUnreadMsgCount(0); return; }
    const { count } = await supabase.from("messages").select("*", { count: "exact", head: true })
      .in("conversation_id", convos.map((c: any) => c.id)).neq("sender_id", uid).eq("read", false);
    setUnreadMsgCount(count ?? 0);
  };

  useEffect(() => {
    if (authLoading) return;
    async function load() {
      if (!user) { navigate("/login", { replace: true }); return; }
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (!data) { toast.error("Could not load your profile."); setLoading(false); return; }
      const role = data.role; const arr: string[] = data.roles ?? [];
      if (!(role === "student" || arr.includes("student"))) {
        if (role === "master" || arr.includes("master")) navigate("/masterdashboard", { replace: true });
        else if (role === "leadership" || arr.includes("leadership")) navigate("/leadership", { replace: true });
        else navigate("/tutordashboard", { replace: true });
        return;
      }
      setProfile(data);
      const v = new URLSearchParams(location.search).get("view");
      if (v) setView(v);
      setLoading(false);
      fetchUnreadCount(user.id);
      const ch = supabase.channel("student-msgs-unread")
        .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => fetchUnreadCount(user.id))
        .subscribe();
      return () => { supabase.removeChannel(ch); };
    }
    load();
  }, [navigate, user, authLoading]);

  useEffect(() => { if (view === "messages") setUnreadMsgCount(0); }, [view]);

  const renderView = () => {
    switch (view) {
      case "learning":  return <MyLearning profile={profile} />;
      case "tutors":    return <FindTutor />;
      case "materials": return <StudyMaterials />;
      case "progress":  return <ProgressTracking profile={profile} />;
      case "history":   return <SessionHistory />;
      case "messages":  return <Messaging />;
      case "notices":   return <AnnouncementsView />;
      case "settings":  return <StudentSettings profile={profile} setProfile={setProfile} />;
      default:          return <MyLearning profile={profile} />;
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#0c0b08" }}>
      <div className="w-6 h-6 rounded-full border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
    </div>
  );

  return (
    <div className="flex min-h-screen font-satoshi pt-16" style={{ background: "#0c0b08" }}>
      <Sidebar title="Student" subtitle={profile?.grade_level || "Grade not set"} name={profile?.full_name}
        items={SIDEBAR_ITEMS} activeKey={view} onSelect={setView}
        badges={{ messages: unreadMsgCount }}
        onSignOut={async () => { await supabase.auth.signOut(); navigate("/"); }}
      />
      <main className="flex-1 lg:ml-64 p-8 md:p-12">{renderView()}</main>
    </div>
  );
}

// ─── Shared Sidebar ───────────────────────────────────────────────────────────

interface SidebarProps {
  title: string; subtitle?: string; name?: string;
  items: { key: string; label: string }[];
  activeKey: string; onSelect: (k: string) => void;
  badges?: Record<string, number>;
  onSignOut: () => void;
}

export function Sidebar({ title, subtitle, name, items, activeKey, onSelect, badges = {}, onSignOut }: SidebarProps) {
  return (
    <aside
      className="w-64 hidden lg:flex flex-col fixed h-full left-0 top-0 pt-20 pb-6"
      style={{ background: "#0e0d0a", borderRight: "1px solid rgba(237,224,196,0.07)" }}
    >
      {/* Profile block */}
      <div className="px-7 py-6 mb-2" style={{ borderBottom: "1px solid rgba(237,224,196,0.06)" }}>
        <p className="annotation mb-2" style={{ color: "#c9943a" }}>{title}</p>
        <p className="font-playfair font-bold text-lg" style={{ color: "#ede0c4" }}>{name}</p>
        {subtitle && <p className="annotation mt-1" style={{ opacity: 0.35 }}>{subtitle}</p>}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        {items.map((item) => {
          const active = activeKey === item.key;
          const badge = badges[item.key];
          return (
            <button
              key={item.key}
              onClick={() => onSelect(item.key)}
              className="w-full flex items-center justify-between px-4 py-3 mb-0.5 text-left transition-all"
              style={{
                background: active ? "rgba(201,148,58,0.08)" : "transparent",
                borderLeft: active ? "2px solid #c9943a" : "2px solid transparent",
                color: active ? "#ede0c4" : "rgba(237,224,196,0.32)",
              }}
            >
              <span className="annotation" style={{ letterSpacing: "0.18em" }}>{item.label}</span>
              {badge != null && badge > 0 && (
                <span className="text-[9px] font-black w-4 h-4 flex items-center justify-center"
                  style={{ background: "#c9943a", color: "#0c0b08" }}>
                  {badge > 9 ? "9+" : badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-7 pt-4" style={{ borderTop: "1px solid rgba(237,224,196,0.06)" }}>
        <button onClick={onSignOut} className="annotation opacity-25 hover:opacity-60 transition-opacity">
          Sign out
        </button>
      </div>
    </aside>
  );
}
