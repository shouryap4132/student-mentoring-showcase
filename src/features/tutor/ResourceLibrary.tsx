export default function ResourceLibrary() {
  const resources = [
    { name: "Tutor Handbook", ext: "PDF", desc: "Complete onboarding guide for new tutors" },
    { name: "Effective Communication", ext: "MP4", desc: "Workshop on student-centered communication" },
    { name: "Math Teaching Tools", ext: "ZIP", desc: "Worksheets and visual aids for algebra and geometry" },
  ];

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Resources</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Resource Library
        </h2>
      </div>

      <div className="border" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
        {resources.map((r, i) => (
          <div
            key={r.name}
            className="flex items-center justify-between px-8 py-6 cursor-pointer transition-colors group"
            style={{
              borderBottom: i < resources.length - 1 ? "1px solid rgba(237,224,196,0.06)" : "none",
              background: i % 2 === 0 ? "#131109" : "transparent",
            }}
          >
            <div className="flex items-center gap-5">
              <span
                className="annotation shrink-0"
                style={{ color: "#c9943a", background: "rgba(201,148,58,0.08)", padding: "3px 8px" }}
              >
                {r.ext}
              </span>
              <div>
                <p className="font-bold text-sm" style={{ color: "#ede0c4" }}>{r.name}</p>
                <p className="text-xs mt-0.5" style={{ color: "#7a6e5f" }}>{r.desc}</p>
              </div>
            </div>
            <span
              className="annotation opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ color: "#c9943a" }}
            >
              Download →
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
