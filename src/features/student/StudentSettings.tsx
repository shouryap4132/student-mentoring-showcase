import { useState } from "react";
import { toast } from "sonner";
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

export default function StudentSettings({ profile, setProfile }: any) {
  const [name, setName] = useState(profile?.full_name || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [knowledge, setKnowledge] = useState(profile?.knowledge_level || "");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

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
      toast.success("Photo uploaded successfully!");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleUpdate = async () => {
    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name, bio, knowledge_level: knowledge })
      .eq("id", profile.id);
    if (error) toast.error("Update failed");
    else { setProfile({ ...profile, full_name: name, bio, knowledge_level: knowledge }); toast.success("Settings saved!"); }
    setLoading(false);
  };

  return (
    <div className="max-w-2xl space-y-10">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Account</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Settings
        </h2>
        <p className="text-sm mt-2" style={{ color: "#7a6e5f" }}>Manage your profile and learning preferences.</p>
      </div>

      {/* Avatar */}
      <div className="p-8 border flex items-center gap-8" style={{ background: "#131109", borderColor: "rgba(237,224,196,0.08)" }}>
        <div className="relative shrink-0">
          <div
            className="flex items-center justify-center overflow-hidden font-bold text-2xl"
            style={{ width: 80, height: 80, background: "rgba(201,148,58,0.1)", color: "#c9943a" }}
          >
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              name?.charAt(0).toUpperCase() || "?"
            )}
          </div>
          <label
            className="absolute inset-0 flex items-center justify-center cursor-pointer transition-opacity opacity-0 hover:opacity-100"
            style={{ background: "rgba(12,11,8,0.75)" }}
          >
            <span className="text-xs font-bold text-center" style={{ color: "#ede0c4" }}>
              {uploading ? "Uploading..." : "Change"}
            </span>
            <input type="file" accept="image/*" onChange={uploadAvatar} disabled={uploading} className="hidden" />
          </label>
        </div>
        <div>
          <p className="annotation mb-2" style={{ opacity: 0.4 }}>Profile Photo</p>
          <label className="cursor-pointer">
            <span className="text-sm font-bold border-b" style={{ color: "#c9943a", borderColor: "rgba(201,148,58,0.3)" }}>
              {uploading ? "Uploading..." : "Choose Photo"}
            </span>
            <input type="file" accept="image/*" onChange={uploadAvatar} disabled={uploading} className="hidden" />
          </label>
          <p className="text-xs mt-1" style={{ color: "rgba(237,224,196,0.2)" }}>PNG, JPG up to 2MB</p>
        </div>
      </div>

      {/* Fields */}
      <div className="space-y-5">
        <div>
          <label className="annotation block mb-2" style={{ opacity: 0.4 }}>Display Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            onFocus={focusBorder}
            onBlur={blurBorder}
            style={inputStyle}
          />
        </div>
        <div>
          <label className="annotation block mb-2" style={{ opacity: 0.4 }}>Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell tutors about your learning goals."
            rows={4}
            onFocus={focusBorder}
            onBlur={blurBorder}
            style={inputStyle}
          />
          <p className="annotation mt-1" style={{ opacity: 0.2 }}>{bio.length}/200 characters</p>
        </div>
        <div>
          <label className="annotation block mb-2" style={{ opacity: 0.4 }}>What do you already know?</label>
          <textarea
            value={knowledge}
            onChange={(e) => setKnowledge(e.target.value)}
            placeholder="E.g., 'Intermediate algebra, basic geometry, Python fundamentals'"
            rows={3}
            onFocus={focusBorder}
            onBlur={blurBorder}
            style={inputStyle}
          />
          <p className="annotation mt-1" style={{ opacity: 0.2 }}>Helps tutors customize their approach for you.</p>
        </div>

        <button
          onClick={handleUpdate}
          disabled={loading}
          className="py-4 px-10 text-xs font-black uppercase tracking-widest transition-opacity disabled:opacity-40"
          style={{ background: "#c9943a", color: "#0c0b08" }}
        >
          {loading ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
