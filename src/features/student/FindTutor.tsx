import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { getOrCreateConversation } from "../../lib/chat";
import { queueEmailNotification } from "../../lib/notifications";

export default function FindTutor() {
  const [tutors, setTutors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [requestStatuses, setRequestStatuses] = useState<Record<string, string>>({});
  const [selectedDates, setSelectedDates] = useState<Record<string, string>>({});
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
    const channel = supabase
      .channel("find-tutor-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "requests" }, () => fetchData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLoading(false); return; }

    const [tutorsRes, requestsRes] = await Promise.all([
      supabase.from("profiles").select("id, full_name, bio, subjects, avatar_url").eq("role", "tutor"),
      supabase.from("requests").select("tutor_id, status").eq("student_id", session.user.id),
    ]);

    if (tutorsRes.data) setTutors(tutorsRes.data);
    if (requestsRes.data) {
      const statusMap: Record<string, string> = {};
      requestsRes.data.forEach((r) => { statusMap[String(r.tutor_id).toLowerCase()] = r.status; });
      setRequestStatuses(statusMap);
    }
    setLoading(false);
  };

  const handleRequest = async (tutorId: string, subject: string) => {
    setRequestingId(tutorId);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { toast.error("Please sign in to request a tutor."); setRequestingId(null); return; }

    const { error } = await supabase.from("requests").insert({
      student_id: session.user.id, tutor_id: tutorId, subject: subject || "General Inquiry", status: "pending",
    });

    if (error) {
      toast.error("Error sending request: " + error.message);
    } else {
      setRequestStatuses((prev) => ({ ...prev, [tutorId.toLowerCase()]: "pending" }));
      await queueEmailNotification({
        recipient_user_id: tutorId,
        subject: "New tutoring request",
        body: `A student has requested your help for ${subject || "a session"}.`,
        metadata: { event: "new_request", student_id: session.user.id, tutor_id: tutorId },
      });
    }
    setRequestingId(null);
  };

  const handleMessageTutor = async (tutorId: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const { data: conversation, error } = await getOrCreateConversation(session.user.id, tutorId);
    if (error || !conversation) { toast.error("Could not open chat. Please try again."); return; }
    await queueEmailNotification({
      recipient_user_id: tutorId,
      subject: "New student chat request",
      body: "A student has started a conversation with you.",
      metadata: { event: "new_chat", conversation_id: conversation.id, student_id: session.user.id },
    });
    toast.success("Conversation ready. Open the Messages tab to chat.");
    navigate("/studentdashboard?view=messages");
  };

  const handleSchedule = async (tutorId: string) => {
    const date = selectedDates[tutorId];
    if (!date) { toast.error("Please select a date first"); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { toast.error("Please sign in again."); return; }
    // select() returns the changed rows. Row level security skips rows without an error,
    // so an empty result is the only sign that nothing was scheduled.
    const { data, error } = await supabase
      .from("requests")
      .update({ meeting_date: new Date(date).toISOString(), status: "scheduled" })
      .eq("student_id", session.user.id)
      .eq("tutor_id", tutorId)
      .eq("status", "accepted")
      .select("id");
    if (error) toast.error("Error scheduling: " + error.message);
    else if (!data.length) toast.error("This request cannot be scheduled yet.");
    else { toast.success("Meeting scheduled!"); setRequestStatuses((prev) => ({ ...prev, [tutorId.toLowerCase()]: "scheduled" })); }
  };

  const statusLabel = (status: string | undefined) => {
    if (!status) return "Request Mentorship";
    if (status === "pending") return "Awaiting Response";
    if (status === "scheduled") return "Session Booked";
    return status;
  };

  const statusColor = (status: string | undefined) => {
    if (status === "accepted") return "#c9943a";
    if (status === "pending") return "rgba(237,224,196,0.4)";
    if (status === "scheduled") return "#5a7a5e";
    return "rgba(237,224,196,0.4)";
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-32 gap-4">
      <div className="w-6 h-6 border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
      <p className="annotation" style={{ opacity: 0.35 }}>Syncing Mentors...</p>
    </div>
  );

  return (
    <div className="space-y-10">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Browse</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Find a Mentor
        </h2>
        <p className="text-sm mt-2" style={{ color: "#7a6e5f" }}>
          Connect with certified tutors and schedule your next session.
        </p>
      </div>

      {tutors.length === 0 ? (
        <div className="py-20 border text-center" style={{ borderColor: "rgba(237,224,196,0.07)", borderStyle: "dashed" }}>
          <p className="annotation" style={{ opacity: 0.25 }}>No mentors available</p>
          <p className="font-playfair italic mt-2" style={{ color: "rgba(237,224,196,0.2)", fontSize: "1.1rem" }}>Check back soon.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-px" style={{ background: "rgba(237,224,196,0.06)" }}>
          {tutors.map((tutor) => {
            const tid = String(tutor.id).toLowerCase();
            const status = requestStatuses[tid];
            return (
              <div key={tutor.id} className="p-8 flex flex-col justify-between" style={{ background: "#0c0b08" }}>
                <div>
                  <div className="flex justify-between items-start mb-5">
                    <div
                      className="flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden"
                      style={{ width: 52, height: 52, background: "rgba(201,148,58,0.1)", color: "#c9943a" }}
                    >
                      {tutor.avatar_url ? (
                        <img src={tutor.avatar_url} alt={tutor.full_name} className="w-full h-full object-cover" />
                      ) : (
                        tutor.full_name?.[0]
                      )}
                    </div>
                    {status && (
                      <span className="annotation" style={{ color: statusColor(status) }}>{status}</span>
                    )}
                  </div>
                  <h4 className="font-playfair font-bold text-2xl mb-2" style={{ color: "#ede0c4" }}>{tutor.full_name}</h4>
                  <p className="text-sm leading-relaxed line-clamp-3" style={{ color: "rgba(237,224,196,0.5)" }}>
                    {tutor.bio || "No bio provided."}
                  </p>
                  {tutor.subjects?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {tutor.subjects.map((s: string) => (
                        <span
                          key={s}
                          className="annotation"
                          style={{ color: "rgba(237,224,196,0.35)", background: "rgba(237,224,196,0.05)", padding: "3px 8px" }}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-8 pt-6 border-t" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
                  {status === "accepted" ? (
                    <div className="space-y-3">
                      <div className="p-4 border" style={{ borderColor: "rgba(201,148,58,0.2)", background: "rgba(201,148,58,0.05)" }}>
                        <p className="annotation mb-2" style={{ color: "#c9943a" }}>Request Approved — Pick a time</p>
                        <input
                          type="datetime-local"
                          onChange={(e) => setSelectedDates((prev) => ({ ...prev, [tutor.id]: e.target.value }))}
                          className="w-full px-3 py-2 text-sm outline-none font-satoshi"
                          style={{ background: "rgba(237,224,196,0.04)", border: "1px solid rgba(237,224,196,0.10)", color: "#ede0c4" }}
                        />
                      </div>
                      <button
                        onClick={() => handleSchedule(tutor.id)}
                        className="w-full py-3 text-xs font-black uppercase tracking-widest transition-opacity"
                        style={{ background: "#c9943a", color: "#0c0b08" }}
                      >
                        Confirm Session
                      </button>
                      <button
                        onClick={() => handleMessageTutor(tutor.id)}
                        className="w-full py-3 text-xs font-black uppercase tracking-widest border transition-colors"
                        style={{ borderColor: "rgba(237,224,196,0.15)", color: "#ede0c4", background: "transparent" }}
                      >
                        Message Tutor
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        disabled={!!status || requestingId === tutor.id}
                        onClick={() => handleRequest(tutor.id, tutor.subjects?.[0])}
                        className="w-full py-3 text-xs font-black uppercase tracking-widest transition-opacity disabled:opacity-40"
                        style={{ background: status ? "rgba(237,224,196,0.06)" : "#c9943a", color: status ? "rgba(237,224,196,0.4)" : "#0c0b08" }}
                      >
                        {requestingId === tutor.id ? "Sending..." : statusLabel(status)}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMessageTutor(tutor.id)}
                        className="w-full py-3 text-xs font-black uppercase tracking-widest border transition-colors"
                        style={{ borderColor: "rgba(237,224,196,0.10)", color: "rgba(237,224,196,0.5)", background: "transparent" }}
                      >
                        Message Tutor
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
