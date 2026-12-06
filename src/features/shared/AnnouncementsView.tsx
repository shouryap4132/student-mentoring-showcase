import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function AnnouncementsView() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data } = await supabase
      .from("announcements")
      .select(`
        id, title, body, pinned, target_role, created_at,
        author:profiles!announcements_author_id_fkey(full_name)
      `)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30);

    setAnnouncements(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("announcements-view-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  if (loading) return (
    <div className="flex items-center justify-center py-32">
      <div className="w-6 h-6 border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>From Leadership</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Notices
        </h2>
      </div>

      {announcements.length === 0 ? (
        <div className="py-20 border text-center" style={{ borderColor: "rgba(237,224,196,0.07)", borderStyle: "dashed" }}>
          <p className="annotation" style={{ opacity: 0.25 }}>No announcements yet</p>
          <p className="font-playfair italic mt-2" style={{ color: "rgba(237,224,196,0.2)", fontSize: "1.1rem" }}>
            Check back later for updates.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className="p-8 border transition-colors"
              style={{
                background: ann.pinned ? "rgba(201,148,58,0.04)" : "#131109",
                borderColor: ann.pinned ? "rgba(201,148,58,0.25)" : "rgba(237,224,196,0.07)",
                borderLeft: ann.pinned ? "3px solid #c9943a" : "3px solid transparent",
              }}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3 flex-wrap">
                  {ann.pinned && (
                    <span className="annotation" style={{ color: "#c9943a" }}>Pinned</span>
                  )}
                  {ann.target_role !== "all" && (
                    <span className="annotation" style={{ color: "rgba(237,224,196,0.4)" }}>{ann.target_role}s only</span>
                  )}
                </div>
                <p className="annotation shrink-0" style={{ opacity: 0.25 }}>{timeAgo(ann.created_at)}</p>
              </div>
              <h3 className="font-playfair font-bold text-xl mb-3" style={{ color: "#ede0c4" }}>{ann.title}</h3>
              <p className="leading-relaxed text-sm" style={{ color: "rgba(237,224,196,0.6)" }}>{ann.body}</p>
              <p className="annotation mt-5" style={{ color: "rgba(237,224,196,0.3)" }}>
                — {ann.author?.full_name ?? "Leadership"}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
