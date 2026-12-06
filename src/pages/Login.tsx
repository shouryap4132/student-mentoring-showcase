import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading || !user) return;
    supabase.from("profiles").select("role, roles").eq("id", user.id).maybeSingle().then(({ data }) => {
      const role = data?.role;
      const arr: string[] = data?.roles ?? [];
      if (role === "master" || arr.includes("master")) navigate("/masterdashboard", { replace: true });
      else if (role === "leadership" || arr.includes("leadership")) navigate("/leadership", { replace: true });
      else if (role === "tutor" || arr.includes("tutor")) navigate("/tutordashboard", { replace: true });
      else navigate("/studentdashboard", { replace: true });
    });
  }, [user, authLoading, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { toast.error(error.message); setSubmitting(false); }
  };

  if (authLoading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#0c0b08" }}>
      <div className="w-6 h-6 rounded-full border border-t-transparent animate-spin" style={{ borderColor: "rgba(201,148,58,0.5)", borderTopColor: "#c9943a" }} />
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center px-6 pt-16" style={{ background: "#0c0b08" }}>
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
        className="w-full max-w-md"
      >
        {/* Annotation */}
        <div className="flex items-center gap-4 mb-8">
          <span className="annotation">Sign in</span>
          <span className="flex-1 h-px" style={{ background: "rgba(237,224,196,0.08)" }} />
        </div>

        <h1 className="font-playfair font-bold mb-10 leading-tight" style={{ fontSize: "clamp(2.2rem, 5vw, 3.5rem)", color: "#ede0c4" }}>
          Welcome<br /><span className="italic" style={{ color: "#c9943a" }}>back.</span>
        </h1>

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <label className="annotation">Email address</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@school.edu" required
              className="w-full px-4 py-3.5 text-sm font-satoshi outline-none transition-colors"
              style={{
                background: "rgba(237,224,196,0.04)",
                border: "1px solid rgba(237,224,196,0.10)",
                color: "#ede0c4",
              }}
              onFocus={(e) => (e.target.style.borderColor = "rgba(201,148,58,0.4)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(237,224,196,0.10)")}
            />
          </div>
          <div className="space-y-2">
            <label className="annotation">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••" required
              className="w-full px-4 py-3.5 text-sm font-satoshi outline-none transition-colors"
              style={{
                background: "rgba(237,224,196,0.04)",
                border: "1px solid rgba(237,224,196,0.10)",
                color: "#ede0c4",
              }}
              onFocus={(e) => (e.target.style.borderColor = "rgba(201,148,58,0.4)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(237,224,196,0.10)")}
            />
          </div>

          <div className="pt-2">
            <motion.button
              type="submit" disabled={submitting}
              whileHover={{ opacity: 0.88 }} whileTap={{ scale: 0.98 }}
              className="w-full py-4 font-black text-[10px] uppercase tracking-[0.3em] disabled:opacity-50 transition-opacity"
              style={{ background: "#c9943a", color: "#0c0b08" }}
            >
              {submitting ? "Verifying..." : "Sign in →"}
            </motion.button>
          </div>
        </form>

        <div className="mt-10 pt-8 border-t flex items-center justify-between" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
          <span className="annotation" style={{ opacity: 0.4 }}>New here?</span>
          <Link to="/signup" className="annotation transition-opacity hover:opacity-80" style={{ color: "#c9943a" }}>
            Create an account →
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
