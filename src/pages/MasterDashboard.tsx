import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";
import { useAuth } from "../auth/AuthProvider";
import { Sidebar } from "./StudentDashboard";

export default function MasterDashboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    async function load() {
      if (!user) { navigate("/login", { replace: true }); return; }
      const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (me?.role !== "master") { toast.error("Access denied."); navigate("/studentdashboard", { replace: true }); return; }
      await fetchAllProfiles();
      setLoading(false);
    }
    load();
  }, [navigate, user, authLoading]);

  const fetchAllProfiles = async () => {
    const { data, error } = await supabase.from("profiles").select("id, full_name, email, role, created_at").order("created_at", { ascending: false });
    if (error) { toast.error("Failed to load users."); return; }
    setUsers(data ?? []);
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    setSavingId(userId);
    const { error } = await supabase.rpc("set_user_role", { target_user: userId, new_role: newRole });
    if (error) toast.error(error.message);
    else { toast.success("Role updated."); await fetchAllProfiles(); }
    setSavingId(null);
  };

  const filtered = users.filter((u) =>
    u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#0c0b08" }}>
      <div className="w-6 h-6 rounded-full border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
    </div>
  );

  const roleColor = (role: string) => {
    const map: Record<string, string> = { master: "#c9943a", leadership: "#5a7a5e", tutor: "#8b7355", student: "rgba(237,224,196,0.3)" };
    return map[role] ?? map.student;
  };

  return (
    <div className="flex min-h-screen font-satoshi pt-16" style={{ background: "#0c0b08" }}>
      <Sidebar
        title="Master Admin" name={user?.email ?? ""}
        items={[{ key: "users", label: "All Users" }, { key: "leadership", label: "Leadership Dashboard" }]}
        activeKey="users"
        onSelect={(k) => { if (k === "leadership") navigate("/leadership"); }}
        onSignOut={async () => { await supabase.auth.signOut(); navigate("/"); }}
      />

      <main className="flex-1 lg:ml-64 p-8 md:p-12">
        <div className="max-w-6xl mx-auto">

          {/* Header */}
          <div className="mb-10 pb-8 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
            <h1 className="font-playfair font-bold leading-tight" style={{ fontSize: "clamp(2rem,4vw,3.5rem)", color: "#ede0c4" }}>
              Master Dashboard
            </h1>
            <p className="text-sm mt-2" style={{ color: "#7a6e5f" }}>
              Full user management. Restricted to the master account.
            </p>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Total Users",  value: users.length },
              { label: "Students",     value: users.filter((u) => u.role === "student").length },
              { label: "Tutors",       value: users.filter((u) => u.role === "tutor").length },
              { label: "Leadership",   value: users.filter((u) => u.role === "leadership").length },
            ].map(({ label, value }) => (
              <div key={label} className="p-6 border" style={{ borderColor: "rgba(237,224,196,0.08)", background: "#131109" }}>
                <p className="annotation mb-3" style={{ opacity: 0.4 }}>{label}</p>
                <p className="font-playfair font-bold text-3xl" style={{ color: "#ede0c4" }}>{value}</p>
              </div>
            ))}
          </div>

          {/* Search */}
          <div className="mb-6">
            <input
              type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full px-4 py-3.5 text-sm font-satoshi outline-none transition-colors"
              style={{ background: "rgba(237,224,196,0.04)", border: "1px solid rgba(237,224,196,0.10)", color: "#ede0c4" }}
              onFocus={(e) => (e.target.style.borderColor = "rgba(201,148,58,0.4)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(237,224,196,0.10)")}
            />
            <p className="annotation mt-2" style={{ opacity: 0.3 }}>{filtered.length} of {users.length} users</p>
          </div>

          {/* Table */}
          <div className="border overflow-hidden" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
            {filtered.length === 0 ? (
              <div className="p-10 text-center annotation" style={{ opacity: 0.35 }}>No users found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr style={{ background: "#131109", borderBottom: "1px solid rgba(237,224,196,0.07)" }}>
                      {["Name", "Email", "Role", "Change Role"].map((h) => (
                        <th key={h} className="px-6 py-4 text-left annotation" style={{ opacity: 0.4 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((u, i) => (
                      <tr key={u.id}
                        className="border-b transition-colors"
                        style={{ borderColor: "rgba(237,224,196,0.05)", background: i % 2 === 0 ? "transparent" : "rgba(237,224,196,0.015)" }}>
                        <td className="px-6 py-4 font-bold text-sm" style={{ color: "#ede0c4" }}>{u.full_name || "Unknown"}</td>
                        <td className="px-6 py-4 text-sm" style={{ color: "#7a6e5f" }}>{u.email}</td>
                        <td className="px-6 py-4">
                          <span className="annotation" style={{ color: roleColor(u.role) }}>{u.role}</span>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)} disabled={savingId === u.id}
                            className="px-3 py-2 text-xs font-bold outline-none disabled:opacity-50 cursor-pointer"
                            style={{ background: "rgba(237,224,196,0.06)", border: "1px solid rgba(237,224,196,0.10)", color: "#ede0c4" }}
                          >
                            <option value="student"    style={{ background: "#131109" }}>Student</option>
                            <option value="tutor"      style={{ background: "#131109" }}>Tutor</option>
                            <option value="leadership" style={{ background: "#131109" }}>Leadership</option>
                            <option value="master"     style={{ background: "#131109" }}>Master</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
