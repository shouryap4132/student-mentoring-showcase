import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";
import { appendConversationMessage } from "../lib/chat";

export default function Messaging() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const selectedConvId = useRef<string | null>(null);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    let messagesChannel: any;
    let convoChannel: any;

    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setLoading(false); return; }

      const uid = session.user.id;
      setUserId(uid);
      userIdRef.current = uid;
      await fetchConversations(uid);
      setLoading(false);

      messagesChannel = supabase
        .channel("messages-realtime")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
          if (payload.new.conversation_id === selectedConvId.current) {
            setMessages((prev) => [...prev, payload.new]);
            if (payload.new.sender_id !== userIdRef.current) {
              supabase.from("messages").update({ read: true }).eq("id", payload.new.id).then(() => {});
            }
          }
          if (userIdRef.current) fetchConversations(userIdRef.current);
        })
        .subscribe();

      convoChannel = supabase
        .channel("conversations-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, () => {
          if (userIdRef.current) fetchConversations(userIdRef.current);
        })
        .subscribe();
    }

    init();
    return () => {
      if (messagesChannel) supabase.removeChannel(messagesChannel);
      if (convoChannel) supabase.removeChannel(convoChannel);
    };
  }, []);

  const fetchConversations = async (uid: string) => {
    const { data, error } = await supabase
      .from("conversations")
      .select(`
        id, participant1_id, participant2_id, last_message, last_message_at,
        p1:profiles!conversations_participant1_id_fkey(full_name, avatar_url),
        p2:profiles!conversations_participant2_id_fkey(full_name, avatar_url)
      `)
      .or(`participant1_id.eq.${uid},participant2_id.eq.${uid}`)
      .order("last_message_at", { ascending: false });

    if (!error) setConversations(data ?? []);
  };

  const selectConversation = async (conv: any) => {
    setSelected(conv);
    selectedConvId.current = conv.id;
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conv.id)
      .order("created_at", { ascending: true });
    setMessages(data ?? []);
    if (userId) {
      await supabase
        .from("messages")
        .update({ read: true })
        .eq("conversation_id", conv.id)
        .neq("sender_id", userId);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !selected || !userId) return;
    setSending(true);
    const { error } = await appendConversationMessage(selected.id, userId, text);
    if (error) toast.error("Failed to send message");
    else setText("");
    setSending(false);
  };

  const otherParticipant = (conv: any) =>
    conv.participant1_id === userId ? conv.p2 : conv.p1;

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  if (loading) return (
    <div className="flex justify-center items-center h-96">
      <div className="w-6 h-6 border animate-spin" style={{ borderColor: "rgba(201,148,58,0.3)", borderTopColor: "#c9943a" }} />
    </div>
  );

  return (
    <div>
      <div className="mb-8 pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Inbox</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Messages
        </h2>
      </div>

      <div className="flex gap-0 border" style={{ borderColor: "rgba(237,224,196,0.08)", height: 560 }}>
        {/* Conversation list */}
        <div className="flex flex-col" style={{ width: 280, borderRight: "1px solid rgba(237,224,196,0.08)", background: "#0e0d0a" }}>
          <div className="px-5 py-4 border-b" style={{ borderColor: "rgba(237,224,196,0.06)" }}>
            <p className="annotation" style={{ opacity: 0.35 }}>Conversations</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <p className="p-6 text-sm text-center" style={{ color: "rgba(237,224,196,0.3)" }}>No conversations yet</p>
            ) : (
              conversations.map((conv) => {
                const other = otherParticipant(conv);
                const isSelected = selected?.id === conv.id;
                return (
                  <button
                    key={conv.id}
                    onClick={() => selectConversation(conv)}
                    className="w-full text-left transition-colors"
                    style={{
                      padding: "14px 20px",
                      borderBottom: "1px solid rgba(237,224,196,0.05)",
                      background: isSelected ? "rgba(201,148,58,0.08)" : "transparent",
                      borderLeft: isSelected ? "2px solid #c9943a" : "2px solid transparent",
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="shrink-0 flex items-center justify-center overflow-hidden font-bold text-xs"
                        style={{ width: 34, height: 34, background: "rgba(237,224,196,0.06)", color: "#c9943a" }}
                      >
                        {other?.avatar_url ? (
                          <img src={other.avatar_url} alt={other.full_name} className="w-full h-full object-cover" />
                        ) : (
                          other?.full_name?.[0] ?? "?"
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate" style={{ color: "#ede0c4" }}>{other?.full_name}</p>
                        <p className="text-xs truncate" style={{ color: "rgba(237,224,196,0.35)" }}>{conv.last_message || "No messages yet"}</p>
                      </div>
                    </div>
                    {conv.last_message_at && (
                      <p className="text-right mt-1" style={{ fontSize: 9, color: "rgba(237,224,196,0.2)" }}>{timeAgo(conv.last_message_at)}</p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Message pane */}
        {selected ? (
          <div className="flex-1 flex flex-col" style={{ background: "#0c0b08" }}>
            <div className="px-6 py-4 border-b flex items-center gap-3" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
              <div
                className="flex items-center justify-center font-bold text-xs shrink-0"
                style={{ width: 32, height: 32, background: "rgba(201,148,58,0.12)", color: "#c9943a" }}
              >
                {otherParticipant(selected)?.avatar_url ? (
                  <img src={otherParticipant(selected).avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  otherParticipant(selected)?.full_name?.[0] ?? "?"
                )}
              </div>
              <span className="font-bold text-sm" style={{ color: "#ede0c4" }}>{otherParticipant(selected)?.full_name}</span>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {messages.length === 0 && (
                <p className="text-center italic py-8" style={{ color: "rgba(237,224,196,0.3)", fontSize: 13 }}>
                  No messages yet. Say hello.
                </p>
              )}
              {messages.map((msg) => {
                const isOwn = msg.sender_id === userId;
                return (
                  <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                    <div
                      className="max-w-xs px-4 py-3 text-sm"
                      style={{
                        background: isOwn ? "#c9943a" : "rgba(237,224,196,0.07)",
                        color: isOwn ? "#0c0b08" : "#ede0c4",
                      }}
                    >
                      <p>{msg.content}</p>
                      <p className="mt-1" style={{ fontSize: 9, opacity: 0.55 }}>{timeAgo(msg.created_at)}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="flex gap-0 border-t" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-5 py-4 text-sm outline-none font-satoshi"
                style={{
                  background: "rgba(237,224,196,0.03)",
                  color: "#ede0c4",
                  border: "none",
                }}
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="px-6 text-xs font-black uppercase tracking-widest disabled:opacity-40 transition-opacity"
                style={{ background: "#c9943a", color: "#0c0b08", border: "none" }}
              >
                {sending ? "..." : "Send"}
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center" style={{ background: "#0c0b08" }}>
            <div className="text-center">
              <p className="annotation mb-3" style={{ opacity: 0.25 }}>Select a conversation</p>
              <p className="font-playfair italic text-2xl" style={{ color: "rgba(237,224,196,0.2)" }}>to start reading</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
