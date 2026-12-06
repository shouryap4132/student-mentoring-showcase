import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function ProgressTracking({ profile }: any) {
  const [progress, setProgress] = useState({
    hoursLearned: 0, sessionsAttended: 0, goalHours: profile?.goal_hours || 30, loading: true,
  });

  useEffect(() => {
    async function fetchProgress() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setProgress({ hoursLearned: 0, sessionsAttended: 0, goalHours: profile?.goal_hours || 30, loading: false });
        return;
      }

      const { data, error } = await supabase
        .from("hours_logs")
        .select("hours")
        .eq("student_id", session.user.id)
        .eq("approved", true);

      if (error) {
        setProgress({ hoursLearned: 0, sessionsAttended: 0, goalHours: profile?.goal_hours || 30, loading: false });
        return;
      }

      const totalHours = (data || []).reduce((sum: number, row: any) => sum + Number(row.hours || 0), 0);
      setProgress({ hoursLearned: totalHours, sessionsAttended: data?.length || 0, goalHours: profile?.goal_hours || 30, loading: false });
    }

    fetchProgress();

    let channel: any = null;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return;
      channel = supabase
        .channel(`progress-${session.user.id}`)
        .on("postgres_changes",
          { event: "*", schema: "public", table: "hours_logs", filter: `student_id=eq.${session.user.id}` },
          () => fetchProgress())
        .subscribe();
    });

    return () => { if (channel) supabase.removeChannel(channel); };
  }, [profile]);

  const percentage = progress.goalHours
    ? Math.min(100, (progress.hoursLearned / progress.goalHours) * 100)
    : 0;

  return (
    <div className="space-y-12">
      {/* The number IS the headline — no section header needed */}
      <div>
        <p className="font-playfair font-bold leading-none" style={{ fontSize: "clamp(5rem,14vw,11rem)", color: "#ede0c4", opacity: progress.loading ? 0.2 : 1 }}>
          {progress.loading ? "—" : `${percentage.toFixed(0)}%`}
        </p>
        <p className="annotation mt-3" style={{ color: "#c9943a" }}>
          of {progress.goalHours}-hour monthly goal completed
        </p>
      </div>

      {/* Thin animated amber track */}
      <div>
        <div className="w-full h-px" style={{ background: "rgba(237,224,196,0.08)" }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="h-px"
            style={{ background: "#c9943a" }}
          />
        </div>
        <div className="flex justify-between mt-2">
          <span className="annotation" style={{ opacity: 0.2 }}>0 hrs</span>
          <span className="annotation" style={{ opacity: 0.2 }}>{progress.goalHours} hrs</span>
        </div>
      </div>

      {/* Secondary stats — no cards, just ruled pairs */}
      <div className="flex gap-12 pt-4" style={{ borderTop: "1px solid rgba(237,224,196,0.06)" }}>
        <div>
          <p className="annotation mb-2" style={{ opacity: 0.3 }}>Hours learned</p>
          <p className="font-playfair font-bold text-3xl" style={{ color: "#ede0c4" }}>
            {progress.loading ? "—" : progress.hoursLearned.toFixed(1)}
          </p>
        </div>
        <div>
          <p className="annotation mb-2" style={{ opacity: 0.3 }}>Sessions completed</p>
          <p className="font-playfair font-bold text-3xl" style={{ color: "#ede0c4" }}>
            {progress.loading ? "—" : progress.sessionsAttended}
          </p>
        </div>
      </div>

      {percentage >= 100 && (
        <div className="p-6" style={{ background: "rgba(201,148,58,0.06)", borderLeft: "2px solid #c9943a" }}>
          <p className="font-playfair italic text-lg" style={{ color: "#c9943a" }}>
            Goal reached. Keep going.
          </p>
        </div>
      )}
    </div>
  );
}
