import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { queueEmailNotification } from "../../lib/notifications";

const inputStyle = {
  background: "rgba(237,224,196,0.04)",
  border: "1px solid rgba(237,224,196,0.10)",
  color: "#ede0c4",
  outline: "none",
  width: "100%",
  padding: "14px 16px",
  fontSize: 14,
  fontFamily: "inherit",
};

const focusBorder = (e: React.FocusEvent<any>) => { e.target.style.borderColor = "rgba(201,148,58,0.4)"; };
const blurBorder  = (e: React.FocusEvent<any>) => { e.target.style.borderColor = "rgba(237,224,196,0.10)"; };

export default function LogHours() {
  const [students, setStudents] = useState<any[]>([]);
  const [studentId, setStudentId] = useState("");
  const [hours, setHours] = useState("");
  const [date, setDate] = useState("");
  const [subject, setSubject] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadStudents() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setLoading(false); return; }

      const { data, error } = await supabase
        .from("requests")
        .select(`student_id, student:profiles!requests_student_id_fkey(full_name)`)
        .eq("tutor_id", session.user.id)
        .in("status", ["accepted", "scheduled", "completed"]);

      if (error) { setLoading(false); return; }

      const uniqueStudents = Array.from(
        new Map((data || []).map((item: any) => [item.student_id, item])).values()
      );
      setStudents(uniqueStudents);
      if (uniqueStudents.length > 0) setStudentId(uniqueStudents[0].student_id);
      setLoading(false);
    }
    loadStudents();
  }, []);

  const handleLogHours = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !date || !hours) { toast.error("Please select a student, date, and hours."); return; }

    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { toast.error("Please sign in again."); setSaving(false); return; }

    const { error } = await supabase.from("hours_logs").insert([{
      tutor_id: session.user.id,
      student_id: studentId,
      session_date: new Date(date).toISOString(),
      hours: Number(hours),
      subject: subject || "General",
      notes,
    }]);

    if (error) {
      toast.error(error.message || "Unable to log hours.");
    } else {
      toast.success("Hours logged successfully.");
      await queueEmailNotification({
        recipient_user_id: studentId,
        subject: "A tutor logged your latest session hours",
        body: `Your tutor recorded ${hours} hour(s) for ${subject || "a tutoring session"}.`,
        metadata: { event: "hours_logged", tutor_id: session.user.id, student_id: studentId },
      });
      setHours(""); setDate(""); setSubject(""); setNotes("");
    }
    setSaving(false);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Tutor Tools</p>
        <h1 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Log Hours
        </h1>
        <p className="text-sm mt-2" style={{ color: "#7a6e5f" }}>
          Record every session so your dashboard metrics update automatically.
        </p>
      </div>

      <div className="max-w-2xl border" style={{ borderColor: "rgba(237,224,196,0.08)", background: "#131109" }}>
        <form onSubmit={handleLogHours} className="p-8 space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="annotation block mb-2" style={{ opacity: 0.4 }}>Student</label>
              {loading ? (
                <div className="h-12 animate-pulse" style={{ background: "rgba(237,224,196,0.04)" }} />
              ) : (
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  onFocus={focusBorder}
                  onBlur={blurBorder}
                  style={{ ...inputStyle }}
                >
                  {students.length === 0 ? (
                    <option value="" style={{ background: "#131109" }}>No students found</option>
                  ) : (
                    students.map((s) => (
                      <option key={s.student_id} value={s.student_id} style={{ background: "#131109" }}>
                        {s.student?.full_name || s.student_id}
                      </option>
                    ))
                  )}
                </select>
              )}
            </div>
            <div>
              <label className="annotation block mb-2" style={{ opacity: 0.4 }}>Date &amp; Time</label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                onFocus={focusBorder}
                onBlur={blurBorder}
                style={inputStyle}
              />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="annotation block mb-2" style={{ opacity: 0.4 }}>Hours</label>
              <input
                type="number"
                min="0"
                step="0.25"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="1.5"
                onFocus={focusBorder}
                onBlur={blurBorder}
                style={inputStyle}
              />
            </div>
            <div>
              <label className="annotation block mb-2" style={{ opacity: 0.4 }}>Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Algebra, Writing, Science"
                onFocus={focusBorder}
                onBlur={blurBorder}
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label className="annotation block mb-2" style={{ opacity: 0.4 }}>Session Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Add session details or student progress notes..."
              onFocus={focusBorder}
              onBlur={blurBorder}
              style={{ ...inputStyle, resize: "none" }}
            />
          </div>

          <button
            type="submit"
            disabled={saving || loading}
            className="w-full py-4 text-xs font-black uppercase tracking-widest transition-opacity disabled:opacity-40"
            style={{ background: "#c9943a", color: "#0c0b08" }}
          >
            {saving ? "Saving..." : "Log Hours"}
          </button>
        </form>
      </div>
    </motion.div>
  );
}
