import { useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";

const inputStyle = {
  background: "rgba(237,224,196,0.04)",
  border: "1px solid rgba(237,224,196,0.10)",
  color: "#ede0c4",
  outline: "none",
  width: "100%",
  padding: "14px 16px",
  fontSize: 14,
  fontFamily: "inherit",
  resize: "none" as const,
};

const focusBorder = (e: React.FocusEvent<any>) => { e.target.style.borderColor = "rgba(201,148,58,0.4)"; };
const blurBorder  = (e: React.FocusEvent<any>) => { e.target.style.borderColor = "rgba(237,224,196,0.10)"; };

export default function VolunteerSettings({ profile, setProfile }: any) {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [formData, setFormData] = useState({
    full_name: profile?.full_name || "",
    bio: profile?.bio || "",
    subjects: profile?.subjects || [],
  });

  const uploadAvatar = async (event: any) => {
    try {
      setUploading(true);
      if (!event.target.files || event.target.files.length === 0) return;
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id;
      if (!userId) throw new Error("User session not found");

      const file = event.target.files[0];
      const fileExt = file.name.split(".").pop();
      const fileName = `${userId}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from("avatars").upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("avatars").getPublicUrl(fileName);
      const publicUrl = `${data.publicUrl}?t=${new Date().getTime()}`;

      const { error: updateError } = await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", userId);
      if (updateError) throw updateError;

      setProfile({ ...profile, avatar_url: publicUrl });
      toast.success("Photo uploaded and saved!");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: formData.full_name, bio: formData.bio, subjects: formData.subjects })
      .eq("id", session?.user?.id);
    if (error) toast.error("Update failed");
    else { setProfile({ ...profile, ...formData }); toast.success("Settings saved."); }
    setLoading(false);
  };

  const addSubject = () => {
    if (newSubject.trim() && !formData.subjects.includes(newSubject.trim())) {
      setFormData({ ...formData, subjects: [...formData.subjects, newSubject.trim()] });
      setNewSubject("");
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl pb-20 space-y-10">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Account</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Volunteer Settings
        </h2>
        <p className="text-sm mt-2" style={{ color: "#7a6e5f" }}>Personalize your tutor profile and availability.</p>
      </div>

      {/* Avatar */}
      <div className="p-8 border flex items-center gap-8" style={{ background: "#131109", borderColor: "rgba(237,224,196,0.08)" }}>
        <div className="relative shrink-0">
          <div
            className="flex items-center justify-center overflow-hidden font-bold text-2xl"
            style={{ width: 80, height: 80, background: "rgba(201,148,58,0.1)", color: "#c9943a" }}
          >
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} className="w-full h-full object-cover" alt="Profile" />
            ) : (
              profile?.full_name?.[0]
            )}
          </div>
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center" style={{ background: "rgba(12,11,8,0.7)" }}>
              <div className="w-5 h-5 border-2 border-t-transparent animate-spin" style={{ borderColor: "#c9943a", borderTopColor: "transparent" }} />
            </div>
          )}
        </div>
        <div>
          <p className="annotation mb-2" style={{ opacity: 0.4 }}>Profile Photo</p>
          <label className="cursor-pointer">
            <span className="text-sm font-bold border-b transition-colors" style={{ color: "#c9943a", borderColor: "rgba(201,148,58,0.3)" }}>
              {uploading ? "Uploading..." : "Change Photo"}
            </span>
            <input type="file" accept="image/*" onChange={uploadAvatar} className="hidden" />
          </label>
          <p className="text-xs mt-1" style={{ color: "rgba(237,224,196,0.2)" }}>PNG, JPG up to 2MB</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSaveAll} className="space-y-6">
        <div>
          <label className="annotation block mb-2" style={{ opacity: 0.4 }}>Full Name</label>
          <input
            type="text"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            onFocus={focusBorder}
            onBlur={blurBorder}
            style={inputStyle}
          />
        </div>
        <div>
          <label className="annotation block mb-2" style={{ opacity: 0.4 }}>Bio / Expertise</label>
          <textarea
            rows={4}
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            placeholder="Describe your background and teaching style..."
            onFocus={focusBorder}
            onBlur={blurBorder}
            style={inputStyle}
          />
        </div>

        <div>
          <label className="annotation block mb-3" style={{ opacity: 0.4 }}>Proficient Subjects</label>
          <div className="flex flex-wrap gap-2 mb-4">
            {formData.subjects?.map((sub: string) => (
              <span
                key={sub}
                className="flex items-center gap-2 text-xs font-bold"
                style={{ background: "rgba(201,148,58,0.1)", color: "#c9943a", padding: "4px 12px" }}
              >
                {sub}
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, subjects: formData.subjects.filter((s: string) => s !== sub) })}
                  style={{ opacity: 0.6 }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-0">
            <input
              type="text"
              value={newSubject}
              placeholder="Add subject (e.g. SAT Math)"
              onChange={(e) => setNewSubject(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSubject())}
              onFocus={focusBorder}
              onBlur={blurBorder}
              style={{ ...inputStyle, width: undefined, flex: 1 }}
            />
            <button
              type="button"
              onClick={addSubject}
              className="px-6 text-xs font-black uppercase tracking-widest"
              style={{ background: "rgba(201,148,58,0.15)", color: "#c9943a", border: "1px solid rgba(201,148,58,0.2)", borderLeft: "none" }}
            >
              Add
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="py-4 px-10 text-xs font-black uppercase tracking-widest transition-opacity disabled:opacity-40"
          style={{ background: "#c9943a", color: "#0c0b08" }}
        >
          {loading ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </motion.div>
  );
}
