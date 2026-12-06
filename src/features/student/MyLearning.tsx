import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function MyLearning({ profile }: any) {
  const [stats, setStats] = useState({ sessionsAttended: 0, hoursLearned: 0, loading: true });

  useEffect(() => {
    async function fetchLearningStats() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setStats({ sessionsAttended: 0, hoursLearned: 0, loading: false }); return; }

      const { data, error } = await supabase
        .from("hours_logs")
        .select("hours")
        .eq("student_id", session.user.id);

      if (error) { setStats({ sessionsAttended: 0, hoursLearned: 0, loading: false }); return; }

      const totalHours = (data || []).reduce((sum: number, row: any) => sum + Number(row.hours || 0), 0);
      setStats({ sessionsAttended: data?.length || 0, hoursLearned: totalHours, loading: false });
    }
    fetchLearningStats();
  }, [profile]);

  const firstName = profile?.full_name?.split(" ")[0] ?? "there";
  const subject = profile?.subjects?.[0] || null;

  return (
    <div className="space-y-12">
      {/* Lead — no header chrome, just the text */}
      <div>
        <h1 className="font-playfair font-bold leading-tight" style={{ fontSize: "clamp(2.4rem,5vw,4rem)", color: "#ede0c4" }}>
          Ready to study,
        </h1>
        <h1 className="font-playfair font-bold leading-tight italic" style={{ fontSize: "clamp(2.4rem,5vw,4rem)", color: "#c9943a" }}>
          {firstName}?
        </h1>
        {subject && (
          <p className="annotation mt-4" style={{ color: "#c9943a", opacity: 0.6 }}>
            Currently studying: {subject}
          </p>
        )}
      </div>

      {/* Stats — unequal to create visual hierarchy */}
      <div className="flex flex-col md:flex-row gap-0" style={{ border: "1px solid rgba(237,224,196,0.08)" }}>
        <div className="p-8 md:p-10 flex-1" style={{ background: "#131109", borderRight: "1px solid rgba(237,224,196,0.06)" }}>
          <p className="annotation mb-3" style={{ opacity: 0.35 }}>Hours learned</p>
          <p className="font-playfair font-bold leading-none" style={{ fontSize: "clamp(3.5rem,8vw,6rem)", color: "#ede0c4" }}>
            {stats.loading ? <span style={{ opacity: 0.2 }}>—</span> : stats.hoursLearned.toFixed(1)}
          </p>
          <p className="annotation mt-2" style={{ color: "#c9943a", opacity: 0.5 }}>total hours</p>
        </div>
        <div className="p-8 flex-shrink-0" style={{ background: "transparent" }}>
          <p className="annotation mb-3" style={{ opacity: 0.35 }}>Sessions attended</p>
          <p className="font-playfair font-bold text-4xl" style={{ color: "#ede0c4" }}>
            {stats.loading ? "—" : stats.sessionsAttended}
          </p>
        </div>
      </div>

      {/* Mentors list — no card, just ruled lines */}
      <div>
        <p className="annotation mb-5" style={{ opacity: 0.3 }}>Current Mentors</p>
        {(profile?.mentors?.length ?? 0) === 0 ? (
          <p className="text-sm" style={{ color: "rgba(237,224,196,0.3)" }}>
            No active mentors yet.{" "}
            <span style={{ color: "#c9943a" }}>Find a mentor →</span>
          </p>
        ) : (
          <div style={{ borderTop: "1px solid rgba(237,224,196,0.07)" }}>
            {profile.mentors.map((mentor: any, i: number) => (
              <div
                key={i}
                className="flex justify-between items-baseline py-4"
                style={{ borderBottom: "1px solid rgba(237,224,196,0.06)" }}
              >
                <p className="font-playfair font-bold text-lg" style={{ color: "#ede0c4" }}>{mentor.name}</p>
                <p className="text-xs" style={{ color: "#7a6e5f" }}>{mentor.subject} · {mentor.schedule}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
