import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";
import { useAuth } from "../auth/AuthProvider";
import { Sidebar } from "./StudentDashboard";

// ─── Shared content primitives ───────────────────────────────────────────────

function PageHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-10 pb-8 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
      <h1 className="font-playfair font-bold leading-tight" style={{ fontSize: "clamp(2rem,4vw,3.5rem)", color: "#ede0c4" }}>
        {title}
      </h1>
      {sub && <p className="text-sm mt-2" style={{ color: "#7a6e5f" }}>{sub}</p>}
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="p-7 border" style={{ borderColor: "rgba(237,224,196,0.08)", background: "#131109" }}>
      <p className="annotation mb-4" style={{ opacity: 0.4 }}>{label}</p>
      <p className="font-playfair font-bold text-3xl" style={{ color: accent ? "#c9943a" : "#ede0c4" }}>{value}</p>
    </div>
  );
}

function ActionBtn({ children, onClick, primary }: any) {
  return (
    <button onClick={onClick}
      className="w-full px-6 py-4 font-black text-[10px] uppercase tracking-[0.25em] text-left transition-all"
      style={primary
        ? { background: "#c9943a", color: "#0c0b08" }
        : { background: "transparent", border: "1px solid rgba(237,224,196,0.10)", color: "rgba(237,224,196,0.5)" }}>
      {children}
    </button>
  );
}

function GlassField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="annotation" style={{ opacity: 0.5 }}>{label}</label>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", background: "rgba(237,224,196,0.04)", border: "1px solid rgba(237,224,196,0.10)",
  color: "#ede0c4", padding: "0.875rem 1rem", fontFamily: "inherit", fontSize: "0.875rem", outline: "none",
};

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function LeadershipDashboard() {
  const [view, setView] = useState("overview");
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [requestSavingId, setRequestSavingId] = useState<string | null>(null);
  const [grantQuery, setGrantQuery] = useState("");
  const [grantLoading, setGrantLoading] = useState(false);
  const [matchingProfiles, setMatchingProfiles] = useState<any[]>([]);
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annTarget, setAnnTarget] = useState("all");
  const [annPinned, setAnnPinned] = useState(false);
  const [annSaving, setAnnSaving] = useState(false);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    async function load() {
      if (!user) { navigate("/login", { replace: true }); return; }
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (!data) { toast.error("Could not load profile."); setLoading(false); return; }
      const role = data?.role; const arr: string[] = data?.roles ?? [];
      if (!(role === "master" || role === "leadership" || arr.includes("master") || arr.includes("leadership"))) {
        navigate("/studentdashboard", { replace: true }); return;
      }
      setProfile(data);
      await Promise.all([fetchLogs(), fetchRequests(), fetchAnnouncements()]);
      setLoading(false);
      const ch1 = supabase.channel("leadership-hours").on("postgres_changes", { event: "*", schema: "public", table: "hours_logs" }, fetchLogs).subscribe();
      const ch2 = supabase.channel("leadership-requests").on("postgres_changes", { event: "*", schema: "public", table: "requests" }, fetchRequests).subscribe();
      const ch3 = supabase.channel("leadership-announcements").on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, fetchAnnouncements).subscribe();
      return () => { supabase.removeChannel(ch1); supabase.removeChannel(ch2); supabase.removeChannel(ch3); };
    }
    load();
  }, [navigate, user, authLoading]);

  const fetchLogs = async () => {
    const { data } = await supabase.from("hours_logs").select("*").order("created_at", { ascending: false }).limit(50);
    setLogs(data ?? []);
  };
  const fetchRequests = async () => {
    const { data } = await supabase.from("requests")
      .select(`id, subject, status, tutor_id, student_id, meeting_date, created_at, student_profile:profiles!requests_student_id_fkey(full_name), tutor_profile:profiles!requests_tutor_id_fkey(full_name)`)
      .eq("status", "pending").order("created_at", { ascending: false }).limit(50);
    setRequests(data ?? []);
  };
  const fetchAnnouncements = async () => {
    const { data } = await supabase.from("announcements")
      .select(`id, title, body, pinned, target_role, created_at, author:profiles!announcements_author_id_fkey(full_name)`)
      .order("created_at", { ascending: false }).limit(20);
    setAnnouncements(data ?? []);
  };

  const handleApprove = async (id: string) => {
    setSavingId(id);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { toast.error("Please sign in again."); setSavingId(null); return; }
    const { error } = await supabase.from("hours_logs").update({ approved: true, approved_by: session.user.id, approved_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Hours approved."); setLogs((l) => l.map((x) => x.id === id ? { ...x, approved: true } : x)); }
    setSavingId(null);
  };

  const handleAcceptRequest = async (id: string) => {
    setRequestSavingId(id);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { toast.error("Please sign in again."); setRequestSavingId(null); return; }
    const { error } = await supabase.from("requests").update({ status: "accepted", accepted_by: session.user.id, accepted_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Request accepted."); setRequests((r) => r.filter((x) => x.id !== id)); }
    setRequestSavingId(null);
  };

  const handleGrantLeadership = async () => {
    if (!grantQuery.trim()) { toast.error("Enter a name to search."); return; }
    setGrantLoading(true);
    const { data, error } = await supabase.from("profiles").select("id, role, full_name").ilike("full_name", `%${grantQuery.trim()}%`).limit(5);
    if (error || !data?.length) { toast.error(error?.message ?? "No user found."); setGrantLoading(false); return; }
    if (data.length > 1) { setMatchingProfiles(data); toast.success(`Found ${data.length} users. Pick one.`); setGrantLoading(false); return; }
    const t = data[0];
    if (t.role === "leadership" || t.role === "master") { toast.error("User already has elevated access."); setGrantLoading(false); return; }
    await promoteProfile(t.id, t.full_name);
  };

  const promoteProfile = async (id: string, name: string) => {
    const { error } = await supabase.rpc("set_user_role", { target_user: id, new_role: "leadership" });
    if (error) toast.error(error.message);
    else { toast.success(`Leadership granted to ${name}.`); setGrantQuery(""); setMatchingProfiles([]); }
    setGrantLoading(false);
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) { toast.error("Title and body are required."); return; }
    setAnnSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { toast.error("Please sign in again."); setAnnSaving(false); return; }
    const { error } = await supabase.from("announcements").insert([{ author_id: session.user.id, title: annTitle.trim(), body: annBody.trim(), target_role: annTarget, pinned: annPinned }]);
    if (error) toast.error(error.message);
    else { toast.success("Announcement posted!"); setAnnTitle(""); setAnnBody(""); setAnnTarget("all"); setAnnPinned(false); fetchAnnouncements(); }
    setAnnSaving(false);
  };

  const handleDeleteAnnouncement = async (id: string) => {
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted."); setAnnouncements((a) => a.filter((x) => x.id !== id)); }
  };

  const handleTogglePin = async (id: string, pinned: boolean) => {
    const { error } = await supabase.from("announcements").update({ pinned: !pinned }).eq("id", id);
    if (error) toast.error(error.message);
    else setAnnouncements((a) => a.map((x) => x.id === id ? { ...x, pinned: !pinned } : x));
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#0c0b08" }}>
      <div className="w-6 h-6 rounded-full border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
    </div>
  );

  const isMaster = profile?.role === "master" || (profile?.roles ?? []).includes("master");
  const pendingLogs = logs.filter((l) => !l.approved).length;

  const sidebarItems = [
    { key: "overview",       label: "Overview" },
    { key: "hours",          label: "Approve Hours" },
    { key: "requests",       label: "Student Requests" },
    { key: "announcements",  label: "Announcements" },
    ...(isMaster ? [{ key: "grant", label: "Grant Leadership" }] : []),
  ];

  return (
    <div className="flex min-h-screen font-satoshi pt-16" style={{ background: "#0c0b08" }}>
      <Sidebar title={isMaster ? "Master Admin" : "Leadership"} name={profile?.full_name}
        items={sidebarItems} activeKey={view} onSelect={setView}
        badges={{ hours: pendingLogs, requests: requests.length }}
        onSignOut={async () => { await supabase.auth.signOut(); navigate("/"); }}
      />

      <main className="flex-1 lg:ml-64 p-8 md:p-12">
        <div className="max-w-4xl mx-auto">

          {view === "overview" && (
            <div className="space-y-8">
              <PageHeader title="Leadership Dashboard" sub="Manage requests, approve hours, and post announcements." />
              <div className="grid gap-4 md:grid-cols-3">
                <StatCard label="Your Role"           value={isMaster ? "Master" : "Leadership"} accent />
                <StatCard label="Pending Requests"    value={String(requests.length)} />
                <StatCard label="Pending Hour Logs"   value={String(pendingLogs)} />
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="p-8 border space-y-3" style={{ borderColor: "rgba(237,224,196,0.08)", background: "#131109" }}>
                  <p className="annotation mb-6" style={{ opacity: 0.4 }}>Quick actions</p>
                  <ActionBtn onClick={() => setView("requests")} primary>Review Requests →</ActionBtn>
                  <ActionBtn onClick={() => setView("hours")}>Approve Hours</ActionBtn>
                  <ActionBtn onClick={() => setView("announcements")}>Post Announcement</ActionBtn>
                  {isMaster && <ActionBtn onClick={() => setView("grant")}>Grant Leadership</ActionBtn>}
                </div>
                <div className="p-8 border" style={{ borderColor: "rgba(237,224,196,0.08)", background: "#131109" }}>
                  <p className="annotation mb-6" style={{ opacity: 0.4 }}>Recent requests</p>
                  <div className="space-y-4">
                    {requests.slice(0, 3).map((r) => (
                      <div key={r.id} className="py-3 border-b" style={{ borderColor: "rgba(237,224,196,0.06)" }}>
                        <p className="font-bold text-sm" style={{ color: "#ede0c4" }}>{r.student_profile?.full_name ?? "Unknown"}</p>
                        <p className="annotation mt-1" style={{ opacity: 0.4 }}>Tutor: {r.tutor_profile?.full_name ?? r.tutor_id}</p>
                      </div>
                    ))}
                    {requests.length === 0 && <p className="annotation" style={{ opacity: 0.3 }}>No pending requests.</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === "hours" && (
            <div className="space-y-6">
              <PageHeader title="Approve Hours" sub="Review and approve tutor-logged hours." />
              {logs.length === 0 ? (
                <p className="annotation" style={{ opacity: 0.35 }}>No logged hours yet.</p>
              ) : logs.map((log) => (
                <div key={log.id} className="p-8 border" style={{ borderColor: "rgba(237,224,196,0.08)", background: "#131109" }}>
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <p className="annotation mb-2" style={{ color: "#c9943a" }}>{log.subject || "General"}</p>
                      <p className="font-playfair font-bold text-2xl" style={{ color: "#ede0c4" }}>{log.hours} hrs logged</p>
                      <p className="text-sm mt-1" style={{ color: "#7a6e5f" }}>Session on {new Date(log.session_date).toLocaleDateString()}</p>
                    </div>
                    <p className="annotation" style={{ color: log.approved ? "#5a7a5e" : "#c9943a" }}>
                      {log.approved ? "✓ Approved" : "Pending"}
                    </p>
                  </div>
                  {!log.approved && (
                    <button onClick={() => handleApprove(log.id)} disabled={savingId === log.id}
                      className="mt-6 px-7 py-3 font-black text-[10px] uppercase tracking-[0.25em] disabled:opacity-50 transition-opacity hover:opacity-85"
                      style={{ background: "#c9943a", color: "#0c0b08" }}>
                      {savingId === log.id ? "Approving..." : "Approve →"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {view === "requests" && (
            <div className="space-y-6">
              <PageHeader title="Student Requests" sub="Accept requests to connect students with tutors." />
              {requests.length === 0 ? (
                <p className="annotation" style={{ opacity: 0.35 }}>No pending requests.</p>
              ) : requests.map((r) => (
                <div key={r.id} className="p-8 border flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  style={{ borderColor: "rgba(237,224,196,0.08)", background: "#131109" }}>
                  <div>
                    <p className="annotation mb-2" style={{ color: "#c9943a" }}>{r.subject || "Tutoring Request"}</p>
                    <p className="font-playfair font-bold text-xl" style={{ color: "#ede0c4" }}>{r.student_profile?.full_name ?? "Unknown"}</p>
                    <p className="text-sm mt-1" style={{ color: "#7a6e5f" }}>Tutor: {r.tutor_profile?.full_name ?? r.tutor_id}</p>
                    <p className="annotation mt-1" style={{ opacity: 0.35 }}>{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                  <button onClick={() => handleAcceptRequest(r.id)} disabled={requestSavingId === r.id}
                    className="px-7 py-3 font-black text-[10px] uppercase tracking-[0.25em] disabled:opacity-50 transition-opacity hover:opacity-85"
                    style={{ background: "#c9943a", color: "#0c0b08" }}>
                    {requestSavingId === r.id ? "Accepting..." : "Accept →"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {view === "announcements" && (
            <div className="space-y-8">
              <PageHeader title="Announcements" sub="Post updates visible to all students and tutors." />
              <div className="p-8 border" style={{ borderColor: "rgba(237,224,196,0.08)", background: "#131109" }}>
                <p className="annotation mb-8" style={{ opacity: 0.45 }}>New announcement</p>
                <form onSubmit={handlePostAnnouncement} className="space-y-5">
                  <GlassField label="Title">
                    <input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Title..." style={inputStyle} />
                  </GlassField>
                  <GlassField label="Body">
                    <textarea value={annBody} onChange={(e) => setAnnBody(e.target.value)} rows={4} placeholder="Write your announcement..."
                      style={{ ...inputStyle, resize: "none" }} />
                  </GlassField>
                  <div className="grid md:grid-cols-2 gap-5">
                    <GlassField label="Audience">
                      <select value={annTarget} onChange={(e) => setAnnTarget(e.target.value)} style={inputStyle}>
                        <option value="all" style={{ background: "#131109" }}>Everyone</option>
                        <option value="student" style={{ background: "#131109" }}>Students Only</option>
                        <option value="tutor" style={{ background: "#131109" }}>Tutors Only</option>
                      </select>
                    </GlassField>
                    <div className="flex items-center gap-3 pt-8">
                      <input type="checkbox" id="pin" checked={annPinned} onChange={(e) => setAnnPinned(e.target.checked)}
                        className="w-4 h-4 cursor-pointer" style={{ accentColor: "#c9943a" }} />
                      <label htmlFor="pin" className="annotation cursor-pointer" style={{ opacity: 0.6 }}>Pin this announcement</label>
                    </div>
                  </div>
                  <button type="submit" disabled={annSaving}
                    className="px-8 py-4 font-black text-[10px] uppercase tracking-[0.25em] disabled:opacity-50 transition-opacity hover:opacity-85"
                    style={{ background: "#c9943a", color: "#0c0b08" }}>
                    {annSaving ? "Posting..." : "Post Announcement →"}
                  </button>
                </form>
              </div>
              {announcements.length > 0 && (
                <div className="space-y-4">
                  <p className="annotation" style={{ opacity: 0.4 }}>Published</p>
                  {announcements.map((ann) => (
                    <div key={ann.id} className="p-6 border" style={{ borderColor: ann.pinned ? "rgba(201,148,58,0.3)" : "rgba(237,224,196,0.07)", background: "#131109" }}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex flex-wrap gap-2 mb-3">
                            {ann.pinned && <span className="annotation" style={{ color: "#c9943a" }}>Pinned</span>}
                            {ann.target_role !== "all" && <span className="annotation" style={{ opacity: 0.4 }}>{ann.target_role}s only</span>}
                          </div>
                          <p className="font-bold text-sm" style={{ color: "#ede0c4" }}>{ann.title}</p>
                          <p className="text-sm mt-2 leading-relaxed" style={{ color: "#7a6e5f" }}>{ann.body}</p>
                          <p className="annotation mt-3" style={{ opacity: 0.28 }}>{new Date(ann.created_at).toLocaleDateString()}</p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button onClick={() => handleTogglePin(ann.id, ann.pinned)} className="annotation px-3 py-2 border transition-opacity hover:opacity-70"
                            style={{ borderColor: "rgba(237,224,196,0.12)", color: "rgba(237,224,196,0.45)" }}>
                            {ann.pinned ? "Unpin" : "Pin"}
                          </button>
                          <button onClick={() => handleDeleteAnnouncement(ann.id)} className="annotation px-3 py-2 border transition-opacity hover:opacity-70"
                            style={{ borderColor: "rgba(201,80,80,0.25)", color: "rgba(201,80,80,0.65)" }}>
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === "grant" && isMaster && (
            <div className="space-y-8">
              <PageHeader title="Grant Leadership" sub="Search your team and promote someone to leadership." />
              <div className="p-8 border" style={{ borderColor: "rgba(237,224,196,0.08)", background: "#131109" }}>
                <div className="flex gap-4">
                  <input value={grantQuery} onChange={(e) => setGrantQuery(e.target.value)} placeholder="Search by full name"
                    style={{ ...inputStyle, flex: 1 }} />
                  <button onClick={handleGrantLeadership} disabled={grantLoading}
                    className="px-7 py-3 font-black text-[10px] uppercase tracking-[0.25em] disabled:opacity-50 transition-opacity hover:opacity-85 shrink-0"
                    style={{ background: "#c9943a", color: "#0c0b08" }}>
                    {grantLoading ? "Searching..." : "Find →"}
                  </button>
                </div>
                {matchingProfiles.length > 1 && (
                  <div className="mt-6 space-y-3">
                    <p className="annotation" style={{ opacity: 0.4 }}>Select a user to promote:</p>
                    {matchingProfiles.map((u) => (
                      <div key={u.id} className="flex items-center justify-between gap-4 py-4 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
                        <p className="font-bold text-sm" style={{ color: "#ede0c4" }}>{u.full_name}</p>
                        <button onClick={() => promoteProfile(u.id, u.full_name)}
                          className="annotation px-5 py-2 transition-opacity hover:opacity-80" style={{ color: "#c9943a" }}>
                          Promote →
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
