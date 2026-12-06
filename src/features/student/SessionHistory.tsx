import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function SessionHistory() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setLoading(false); return; }

      const { data } = await supabase
        .from("hours_logs")
        .select(`
          id, session_date, hours, subject, notes, approved, created_at,
          tutor:profiles!hours_logs_tutor_id_fkey(full_name, avatar_url)
        `)
        .eq("student_id", session.user.id)
        .order("session_date", { ascending: false });

      setSessions(data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-32">
      <div className="w-6 h-6 border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
    </div>
  );

  const totalHours = sessions.reduce((sum, s) => sum + Number(s.hours || 0), 0);
  const approvedHours = sessions.filter((s) => s.approved).reduce((sum, s) => sum + Number(s.hours || 0), 0);

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Your Record</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Session History
        </h2>
        <p className="text-sm mt-2" style={{ color: "#7a6e5f" }}>
          All past sessions, logged by your tutors.
        </p>
      </div>

      {sessions.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Sessions", value: sessions.length.toString() },
            { label: "Total Hours",    value: totalHours.toFixed(1) },
            { label: "Approved Hrs",   value: approvedHours.toFixed(1) },
          ].map(({ label, value }) => (
            <div key={label} className="p-6 border" style={{ background: "#131109", borderColor: "rgba(237,224,196,0.08)" }}>
              <p className="annotation mb-2" style={{ opacity: 0.4 }}>{label}</p>
              <p className="font-playfair font-bold text-3xl" style={{ color: "#ede0c4" }}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="py-20 border text-center" style={{ borderColor: "rgba(237,224,196,0.07)", borderStyle: "dashed" }}>
          <p className="annotation" style={{ opacity: 0.25 }}>No sessions recorded yet</p>
          <p className="font-playfair italic mt-2" style={{ color: "rgba(237,224,196,0.2)", fontSize: "1.1rem" }}>
            Sessions appear here once your tutor logs them.
          </p>
        </div>
      ) : (
        <div className="border overflow-hidden" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
          {sessions.map((s, i) => (
            <div
              key={s.id}
              className="px-8 py-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              style={{
                borderBottom: "1px solid rgba(237,224,196,0.05)",
                background: i % 2 === 0 ? "#131109" : "transparent",
              }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden"
                  style={{ width: 40, height: 40, background: "rgba(201,148,58,0.1)", color: "#c9943a" }}
                >
                  {s.tutor?.avatar_url ? (
                    <img src={s.tutor.avatar_url} className="w-full h-full object-cover" alt="" />
                  ) : (
                    s.tutor?.full_name?.[0] ?? "?"
                  )}
                </div>
                <div>
                  <p className="font-bold text-sm" style={{ color: "#ede0c4" }}>{s.tutor?.full_name ?? "Unknown Tutor"}</p>
                  <p className="text-xs mt-0.5" style={{ color: "#7a6e5f" }}>
                    {new Date(s.session_date).toLocaleDateString("en-US", {
                      weekday: "short", month: "short", day: "numeric", year: "numeric",
                    })}
                  </p>
                  <span
                    className="annotation mt-2 inline-block"
                    style={{ color: "rgba(237,224,196,0.4)", background: "rgba(237,224,196,0.05)", padding: "2px 8px" }}
                  >
                    {s.subject}
                  </span>
                  {s.notes && (
                    <p className="text-sm mt-2 leading-relaxed" style={{ color: "rgba(237,224,196,0.45)" }}>{s.notes}</p>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-playfair font-bold text-3xl" style={{ color: "#ede0c4" }}>{Number(s.hours).toFixed(1)}h</p>
                <span
                  className="annotation mt-1 inline-block"
                  style={{ color: s.approved ? "#5a7a5e" : "#c9943a" }}
                >
                  {s.approved ? "Approved" : "Pending"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
