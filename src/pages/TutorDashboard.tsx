import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";
import { useAuth } from "../auth/AuthProvider";
import { Sidebar } from "./StudentDashboard";
import TutorOverview from "../features/tutor/TutorOverview";
import UpcomingSessions from "../features/tutor/UpcomingSessions";
import StudentRequests from "../features/tutor/StudentRequests";
import ResourceLibrary from "../features/tutor/ResourceLibrary";
import VolunteerSettings from "../features/tutor/VolunteerSettings";
import LogHours from "../features/tutor/LogHours";
import AnnouncementsView from "../features/shared/AnnouncementsView";
import Messaging from "../components/Messaging";

export default function TutorDashboard() {
  const [view, setView] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [requestCount, setRequestCount] = useState(0);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const fetchCount = async (uid: string) => {
    const { count } = await supabase.from("requests").select("*", { count: "exact", head: true }).eq("tutor_id", uid).eq("status", "pending");
    setRequestCount(count ?? 0);
  };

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
      if (!data) { toast.error("Could not load profile."); setLoading(false); return; }
      const role = data.role; const arr: string[] = data.roles ?? [];
      if (!(role === "tutor" || role === "master" || role === "leadership" || arr.includes("tutor") || arr.includes("master") || arr.includes("leadership"))) {
        navigate("/studentdashboard", { replace: true }); return;
      }
      setProfile(data); setLoading(false);
      fetchUnreadCount(user.id);
      const msgCh = supabase.channel("tutor-msgs-unread")
        .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => fetchUnreadCount(user.id))
        .subscribe();
      if (role === "tutor" || role === "master" || arr.includes("tutor") || arr.includes("master")) {
        fetchCount(user.id);
        const reqCh = supabase.channel("tutor-requests-count")
          .on("postgres_changes", { event: "*", schema: "public", table: "requests", filter: `tutor_id=eq.${user.id}` }, () => fetchCount(user.id))
          .subscribe();
        return () => { supabase.removeChannel(msgCh); supabase.removeChannel(reqCh); };
      }
      return () => { supabase.removeChannel(msgCh); };
    }
    load();
  }, [navigate, user, authLoading]);

  useEffect(() => { if (view === "messages") setUnreadMsgCount(0); }, [view]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#0c0b08" }}>
      <div className="w-6 h-6 rounded-full border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
    </div>
  );

  const role = profile?.role; const arr: string[] = profile?.roles ?? [];
  const isTutor = role === "tutor" || arr.includes("tutor");
  const isMaster = role === "master" || arr.includes("master");
  const isLeadership = role === "leadership" || arr.includes("leadership");
  const roleLabel = isMaster ? "Master Admin" : isLeadership ? "Leadership" : "Tutor";

  const sidebarItems = [
    { key: "overview",  label: "Overview" },
    ...(isTutor || isMaster ? [
      { key: "sessions",  label: "Upcoming Sessions" },
      { key: "hours",     label: "Log Hours" },
      { key: "requests",  label: "Student Requests" },
      { key: "messages",  label: "Messages" },
      { key: "resources", label: "Resource Library" },
      { key: "notices",   label: "Notices" },
      { key: "settings",  label: "Volunteer Settings" },
    ] : []),
    ...(isMaster || isLeadership ? [{ key: "_leadership", label: "Leadership Dashboard" }] : []),
    ...(isMaster ? [{ key: "_master", label: "Master Dashboard" }] : []),
  ];

  const handleSelect = (key: string) => {
    if (key === "_leadership") { navigate("/leadership"); return; }
    if (key === "_master") { navigate("/masterdashboard"); return; }
    setView(key);
  };

  const renderView = () => {
    switch (view) {
      case "overview":  return <TutorOverview profile={profile} />;
      case "sessions":  return <UpcomingSessions />;
      case "requests":  return <StudentRequests />;
      case "hours":     return <LogHours />;
      case "messages":  return <Messaging />;
      case "resources": return <ResourceLibrary />;
      case "notices":   return <AnnouncementsView />;
      case "settings":  return <VolunteerSettings profile={profile} setProfile={setProfile} />;
      default:          return <TutorOverview profile={profile} />;
    }
  };

  return (
    <div className="flex min-h-screen font-satoshi pt-16" style={{ background: "#0c0b08" }}>
      <Sidebar title={roleLabel} name={profile?.full_name}
        items={sidebarItems} activeKey={view} onSelect={handleSelect}
        badges={{ requests: requestCount, messages: unreadMsgCount }}
        onSignOut={async () => { await supabase.auth.signOut(); navigate("/"); }}
      />
      <main className="flex-1 lg:ml-64 p-8 md:p-12">{renderView()}</main>
    </div>
  );
}
