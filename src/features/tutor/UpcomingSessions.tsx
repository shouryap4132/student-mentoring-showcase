import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";

export default function UpcomingSessions() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchSessions(); }, []);

  const fetchSessions = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLoading(false); return; }

    const { data, error } = await supabase
      .from("requests")
      .select(`id, subject, meeting_date, status, student:profiles!requests_student_id_fkey(full_name)`)
      .eq("tutor_id", session.user.id)
      .eq("status", "scheduled")
      .order("meeting_date", { ascending: true });

    if (!error) setSessions(data || []);
    setLoading(false);
  };

  const handleReschedule = async (sessionId: string) => {
    const { error } = await supabase
      .from("requests")
      .update({ status: "accepted", meeting_date: null })
      .eq("id", sessionId);
    if (error) toast.error("Update failed");
    else { toast.success("Sent back to student to pick a new time."); setSessions((prev) => prev.filter((s) => s.id !== sessionId)); }
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const isToday = new Date().toDateString() === date.toDateString();
    return {
      date: isToday ? "Today" : date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      time: date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }),
      isToday,
    };
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-6 h-6 border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Scheduled</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Session Schedule
        </h2>
        <p className="text-sm mt-2" style={{ color: "#7a6e5f" }}>Your upcoming tutoring appointments.</p>
      </div>

      <div className="border overflow-hidden" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
        {sessions.length === 0 ? (
          <div className="py-16 text-center">
            <p className="annotation" style={{ opacity: 0.25 }}>No scheduled sessions</p>
            <p className="font-playfair italic mt-2" style={{ color: "rgba(237,224,196,0.2)", fontSize: "1.1rem" }}>
              Accept a request to get started.
            </p>
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr style={{ background: "#131109", borderBottom: "1px solid rgba(237,224,196,0.07)" }}>
                {["Student", "Subject", "Date / Time", "Action"].map((h) => (
                  <th key={h} className="px-6 py-4 annotation" style={{ opacity: 0.4 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sessions.map((session, i) => {
                const dt = formatDateTime(session.meeting_date);
                return (
                  <tr
                    key={session.id}
                    className="group transition-colors"
                    style={{
                      borderBottom: "1px solid rgba(237,224,196,0.05)",
                      background: i % 2 === 0 ? "transparent" : "rgba(237,224,196,0.015)",
                    }}
                  >
                    <td className="px-6 py-4 font-bold text-sm" style={{ color: "#ede0c4" }}>{session.student?.full_name || "Unknown"}</td>
                    <td className="px-6 py-4 text-sm" style={{ color: "#7a6e5f" }}>{session.subject}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className="font-bold" style={{ color: dt.isToday ? "#c9943a" : "#ede0c4" }}>{dt.date}</span>
                      <span className="ml-2" style={{ color: "#7a6e5f" }}>@ {dt.time}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-3 items-center">
                        <button
                          onClick={() => handleReschedule(session.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity annotation"
                          style={{ color: "rgba(237,224,196,0.4)" }}
                        >
                          Reschedule
                        </button>
                        {dt.isToday ? (
                          <button
                            className="px-4 py-2 text-xs font-black uppercase tracking-widest"
                            style={{ background: "#c9943a", color: "#0c0b08" }}
                          >
                            Join Room
                          </button>
                        ) : (
                          <button
                            className="px-4 py-2 text-xs font-black uppercase tracking-widest border cursor-not-allowed"
                            style={{ borderColor: "rgba(237,224,196,0.08)", color: "rgba(237,224,196,0.2)", background: "transparent" }}
                          >
                            Locked
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </motion.div>
  );
}
