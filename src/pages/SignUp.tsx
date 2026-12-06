import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../lib/supabase";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";

const inputStyle: React.CSSProperties = {
  background: "rgba(237,224,196,0.04)",
  border: "1px solid rgba(237,224,196,0.10)",
  color: "#ede0c4",
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="annotation">{label}</label>
      {children}
    </div>
  );
}

function GInput({ type = "text", value, onChange, placeholder, required = false }: any) {
  return (
    <input
      type={type} value={value} onChange={onChange} placeholder={placeholder} required={required}
      className="w-full px-4 py-3.5 text-sm font-satoshi outline-none transition-colors"
      style={inputStyle}
      onFocus={(e) => (e.target.style.borderColor = "rgba(201,148,58,0.4)")}
      onBlur={(e) => (e.target.style.borderColor = "rgba(237,224,196,0.10)")}
    />
  );
}

export default function SignUp() {
  const [role, setRole] = useState<"student" | "tutor" | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [gradeLevel, setGradeLevel] = useState("");
  const [subjectExpertise, setSubjectExpertise] = useState("");
  const [bio, setBio] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: role ?? "student",
          grade_level: role === "student" ? gradeLevel : null,
          subjects: role === "tutor" ? subjectExpertise : null,
          bio,
          qualifications: role === "tutor" ? qualifications : null,
        },
      },
    });
    if (error) toast.error(error.message);
    else { toast.success("Account created! Please sign in."); navigate("/login"); }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen px-8 md:px-14 pt-28 pb-20" style={{ background: "#0c0b08" }}>
      <div className="max-w-4xl">

        {/* Editorial header */}
        <div className="flex items-center gap-5 mb-8">
          <span className="annotation" style={{ color: "#c9943a" }}>Create account</span>
          <span className="w-12 h-px" style={{ background: "rgba(237,224,196,0.10)" }} />
        </div>

        <h1 className="font-playfair font-bold leading-[0.9] tracking-[-0.02em] mb-16"
          style={{ fontSize: "clamp(3rem, 7vw, 7rem)", color: "#ede0c4" }}>
          Join the<br />
          <span className="italic" style={{ color: "#c9943a" }}>community.</span>
        </h1>

        {/* Role selector — not cards, editorial choice blocks */}
        <div className="mb-14">
          <p className="annotation mb-8" style={{ opacity: 0.45 }}>First, tell us who you are.</p>
          <div className="grid md:grid-cols-2 gap-4">
            {(["student", "tutor"] as const).map((r) => (
              <motion.button
                key={r}
                onClick={() => setRole(r)}
                whileHover={{ x: 4 }}
                className="text-left p-8 border transition-all"
                style={{
                  borderColor: role === r ? "rgba(201,148,58,0.5)" : "rgba(237,224,196,0.08)",
                  background: role === r ? "rgba(201,148,58,0.07)" : "transparent",
                }}
              >
                <div className="annotation mb-4" style={{ color: role === r ? "#c9943a" : "rgba(237,224,196,0.35)" }}>
                  {r === "student" ? "01" : "02"}
                </div>
                <h3 className="font-playfair font-bold text-2xl mb-3" style={{ color: "#ede0c4" }}>
                  {r === "student" ? "I want to learn" : "I want to tutor"}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "#7a6e5f" }}>
                  {r === "student"
                    ? "Find a peer mentor to help you master any subject."
                    : "Share your knowledge and help other students grow."}
                </p>
                {role === r && (
                  <div className="mt-5 flex items-center gap-3">
                    <div className="w-8 h-px" style={{ background: "#c9943a" }} />
                    <span className="annotation" style={{ color: "#c9943a" }}>Selected</span>
                  </div>
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Form */}
        <AnimatePresence mode="wait">
          {role && (
            <motion.div
              key={role}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="flex items-center gap-5 mb-10">
                <span className="annotation" style={{ color: "#c9943a" }}>
                  {role === "student" ? "Student details" : "Tutor application"}
                </span>
                <span className="flex-1 h-px" style={{ background: "rgba(237,224,196,0.08)" }} />
              </div>

              <form onSubmit={handleSignUp} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <Field label="Full name">
                    <GInput value={fullName} onChange={(e: any) => setFullName(e.target.value)} placeholder="Alex Rivera" required />
                  </Field>
                  <Field label="Email">
                    <GInput type="email" value={email} onChange={(e: any) => setEmail(e.target.value)} placeholder="alex@school.edu" required />
                  </Field>
                </div>

                {role === "tutor" ? (
                  <>
                    <Field label="Primary subject expertise">
                      <GInput value={subjectExpertise} onChange={(e: any) => setSubjectExpertise(e.target.value)} placeholder="e.g. AP Calculus, Physics" required />
                    </Field>
                    <Field label="Short bio">
                      <GInput value={bio} onChange={(e: any) => setBio(e.target.value)} placeholder="Share your teaching background" required />
                    </Field>
                    <Field label="Qualifications">
                      <GInput value={qualifications} onChange={(e: any) => setQualifications(e.target.value)} placeholder="e.g. Certified Tutor, STEM Mentor" required />
                    </Field>
                  </>
                ) : (
                  <>
                    <Field label="Current grade level">
                      <GInput value={gradeLevel} onChange={(e: any) => setGradeLevel(e.target.value)} placeholder="e.g. 11th Grade" required />
                    </Field>
                    <Field label="Short bio">
                      <GInput value={bio} onChange={(e: any) => setBio(e.target.value)} placeholder="What are you studying?" required />
                    </Field>
                  </>
                )}

                <Field label="Password">
                  <GInput type="password" value={password} onChange={(e: any) => setPassword(e.target.value)} placeholder="••••••••" required />
                </Field>

                <div className="flex flex-col sm:flex-row gap-4 items-start pt-4">
                  <motion.button
                    type="submit" disabled={submitting}
                    whileHover={{ opacity: 0.88 }} whileTap={{ scale: 0.97 }}
                    className="px-10 py-4 font-black text-[10px] uppercase tracking-[0.3em] disabled:opacity-50 transition-opacity"
                    style={{ background: "#c9943a", color: "#0c0b08" }}
                  >
                    {submitting ? "Creating..." : "Create account →"}
                  </motion.button>
                  <Link to="/login">
                    <button className="px-10 py-4 border font-black text-[10px] uppercase tracking-[0.3em] transition-colors hover:border-cream/30"
                      style={{ borderColor: "rgba(237,224,196,0.12)", color: "#7a6e5f" }}>
                      Already a member
                    </button>
                  </Link>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
