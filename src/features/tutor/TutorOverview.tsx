import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function TutorOverview({ profile }: any) {
  const [nextMeeting, setNextMeeting] = useState<any>(null);
  const [metrics, setMetrics] = useState({ volunteeredHours: 0, rating: 5.0, activeMentees: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const tutorId = session.user.id;

      const { data: meetingData } = await supabase
        .from("requests")
        .select(`meeting_date, student:profiles!requests_student_id_fkey(full_name)`)
        .eq("tutor_id", tutorId)
        .eq("status", "scheduled")
        .gte("meeting_date", new Date().toISOString())
        .order("meeting_date", { ascending: true })
        .limit(1)
        .maybeSingle();

      const { data: menteesData } = await supabase
        .from("requests")
        .select("student_id")
        .eq("tutor_id", tutorId)
        .in("status", ["accepted", "scheduled"]);
      const uniqueMentees = new Set(menteesData?.map((m: any) => m.student_id)).size;

      const { data: logRows } = await supabase.from("hours_logs").select("hours").eq("tutor_id", tutorId);
      const volunteeredHours = (logRows || []).reduce((sum: number, row: any) => sum + Number(row.hours || 0), 0);

      setMetrics({ volunteeredHours, rating: profile?.avg_rating || 5.0, activeMentees: uniqueMentees });
      if (meetingData) setNextMeeting(meetingData);
      setLoading(false);
    }

    fetchDashboardData();

    let requestsChannel: any = null;
    let hoursChannel: any = null;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return;
      requestsChannel = supabase
        .channel(`overview-requests-${session.user.id}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "requests", filter: `tutor_id=eq.${session.user.id}` }, fetchDashboardData)
        .subscribe();
      hoursChannel = supabase
        .channel(`overview-hours-${session.user.id}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "hours_logs", filter: `tutor_id=eq.${session.user.id}` }, fetchDashboardData)
        .subscribe();
    });

    return () => {
      if (requestsChannel) supabase.removeChannel(requestsChannel);
      if (hoursChannel) supabase.removeChannel(hoursChannel);
    };
  }, [profile]);

  const formatMeetingDate = (dateString: string) =>
    new Date(dateString).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  const firstName = profile?.full_name?.split(" ")[0] ?? "there";

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">
      {/* Asymmetric hero — giant hours stat dominates left, greeting right */}
      <div className="flex flex-col md:flex-row md:items-end gap-8 pb-8 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <div className="flex-1">
          <p className="font-playfair font-bold leading-none" style={{ fontSize: "clamp(5rem,12vw,10rem)", color: "#ede0c4", opacity: loading ? 0.2 : 1 }}>
            {loading ? "—" : metrics.volunteeredHours}
          </p>
          <p className="annotation mt-2" style={{ color: "#c9943a" }}>Hours volunteered</p>
        </div>
        <div className="md:text-right pb-2">
          <p className="font-playfair text-2xl" style={{ color: "rgba(237,224,196,0.55)" }}>
            Good work,{" "}
            <span className="italic" style={{ color: "#ede0c4" }}>{firstName}.</span>
          </p>
          {nextMeeting ? (
            <div className="mt-3">
              <p className="annotation" style={{ opacity: 0.35 }}>Next session</p>
              <p className="font-bold text-sm mt-1" style={{ color: "#c9943a" }}>{formatMeetingDate(nextMeeting.meeting_date)}</p>
              <p className="text-xs" style={{ color: "#7a6e5f" }}>with {nextMeeting.student?.full_name}</p>
            </div>
          ) : (
            <p className="text-sm italic mt-3" style={{ color: "rgba(237,224,196,0.25)" }}>No upcoming sessions.</p>
          )}
        </div>
      </div>

      {/* Secondary stats as a horizontal strip — no equal cards */}
      <div className="flex gap-0" style={{ border: "1px solid rgba(237,224,196,0.08)" }}>
        {[
          { label: "Student Rating", value: loading ? "—" : metrics.rating.toFixed(1), unit: "/ 5.0" },
          { label: "Active Mentees", value: loading ? "—" : metrics.activeMentees.toString(), unit: "students" },
        ].map(({ label, value, unit }, i) => (
          <div
            key={label}
            className="flex-1 p-6"
            style={{
              background: "#131109",
              borderRight: i === 0 ? "1px solid rgba(237,224,196,0.08)" : "none",
            }}
          >
            <p className="annotation mb-2" style={{ opacity: 0.35 }}>{label}</p>
            <p className="font-playfair font-bold text-3xl" style={{ color: "#ede0c4" }}>
              {value}
              <span className="text-sm font-normal ml-2" style={{ color: "#c9943a" }}>{unit}</span>
            </p>
          </div>
        ))}
      </div>

      {/* Quote — no card, just left-bordered type */}
      <div className="pl-6" style={{ borderLeft: "2px solid rgba(201,148,58,0.2)" }}>
        <p className="font-playfair italic text-lg leading-relaxed" style={{ color: "rgba(237,224,196,0.5)" }}>
          "Teaching is the highest form of understanding."
        </p>
        <p className="annotation mt-3" style={{ color: "#c9943a", opacity: 0.6 }}>— Aristotle</p>
      </div>
    </motion.div>
  );
}
