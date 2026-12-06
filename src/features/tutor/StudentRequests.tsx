import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { queueEmailNotification } from "../../lib/notifications";

export default function StudentRequests() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLoading(false); return; }

    const { data, error } = await supabase
      .from("requests")
      .select(`id, subject, status, tutor_id, student_id, student:profiles!requests_student_id_fkey(full_name, grade_level)`)
      .eq("tutor_id", session.user.id)
      .eq("status", "pending");

    if (!error) setRequests(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleAccept = async (requestId: string, studentId: string) => {
    const { error } = await supabase.from("requests").update({ status: "accepted" }).eq("id", requestId);
    if (error) { toast.error("Error accepting request: " + error.message); return; }
    setRequests((prev) => prev.filter((r) => r.id !== requestId));
    await queueEmailNotification({
      recipient_user_id: studentId,
      subject: "Your tutoring request was accepted",
      body: "Your tutor accepted your request. Check your dashboard for scheduling details.",
      metadata: { event: "request_accepted", request_id: requestId },
    });
    toast.success("Request accepted!");
  };

  const handleDecline = async (requestId: string, studentId: string) => {
    const { error } = await supabase.from("requests").update({ status: "declined" }).eq("id", requestId);
    if (error) { toast.error("Error declining request: " + error.message); return; }
    setRequests((prev) => prev.filter((r) => r.id !== requestId));
    await queueEmailNotification({
      recipient_user_id: studentId,
      subject: "Your tutoring request was declined",
      body: "Your tutor declined the request. You can request another tutor or try again later.",
      metadata: { event: "request_declined", request_id: requestId },
    });
    toast.success("Request declined.");
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-6 h-6 border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Incoming</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Student Requests
        </h2>
      </div>

      {requests.length === 0 ? (
        <div className="py-16 border text-center" style={{ borderColor: "rgba(237,224,196,0.07)", borderStyle: "dashed" }}>
          <p className="annotation" style={{ opacity: 0.25 }}>No pending requests</p>
          <p className="font-playfair italic mt-2" style={{ color: "rgba(237,224,196,0.2)", fontSize: "1.1rem" }}>
            You're all caught up.
          </p>
        </div>
      ) : (
        <div className="space-y-0 border" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
          {requests.map((req, i) => (
            <div
              key={req.id}
              className="flex items-center justify-between gap-6 px-8 py-6"
              style={{
                background: i % 2 === 0 ? "#131109" : "transparent",
                borderBottom: "1px solid rgba(237,224,196,0.06)",
              }}
            >
              <div>
                <p className="annotation mb-1" style={{ opacity: 0.35 }}>Incoming Request</p>
                <h4 className="font-playfair font-bold text-xl" style={{ color: "#ede0c4" }}>
                  {req.student?.full_name || "Unknown Student"}
                </h4>
                {req.student?.grade_level && (
                  <p className="text-xs mt-0.5" style={{ color: "#7a6e5f" }}>{req.student.grade_level}</p>
                )}
                <p className="text-sm mt-1" style={{ color: "rgba(237,224,196,0.45)" }}>Subject: {req.subject}</p>
              </div>
              <div className="flex gap-3 shrink-0">
                <button
                  onClick={() => handleDecline(req.id, req.student_id)}
                  className="px-5 py-2.5 text-xs font-black uppercase tracking-widest border transition-colors"
                  style={{ borderColor: "rgba(237,224,196,0.12)", color: "rgba(237,224,196,0.5)", background: "transparent" }}
                >
                  Decline
                </button>
                <button
                  onClick={() => handleAccept(req.id, req.student_id)}
                  className="px-5 py-2.5 text-xs font-black uppercase tracking-widest"
                  style={{ background: "#c9943a", color: "#0c0b08" }}
                >
                  Accept
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
