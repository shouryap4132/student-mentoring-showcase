export default function StudyMaterials() {
  const items = [
    { name: "SAT Prep Guide 2024", ext: "PDF", desc: "Full practice tests and strategy guides" },
    { name: "Algebra II Cheat Sheet", ext: "PDF", desc: "Key formulas and worked examples" },
    { name: "Essay Writing Template", ext: "PDF", desc: "5-paragraph structure with annotated examples" },
  ];

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b" style={{ borderColor: "rgba(237,224,196,0.07)" }}>
        <p className="annotation mb-2" style={{ opacity: 0.4 }}>Your Library</p>
        <h2 className="font-playfair font-bold" style={{ fontSize: "clamp(1.8rem,3vw,2.8rem)", color: "#ede0c4" }}>
          Study Materials
        </h2>
      </div>

      <div className="border" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
        {items.map((item, i) => (
          <div
            key={item.name}
            className="flex items-center justify-between px-8 py-6 cursor-pointer group transition-colors"
            style={{
              borderBottom: i < items.length - 1 ? "1px solid rgba(237,224,196,0.06)" : "none",
              background: i % 2 === 0 ? "#131109" : "transparent",
            }}
          >
            <div className="flex items-center gap-5">
              <span
                className="annotation shrink-0"
                style={{ color: "#c9943a", background: "rgba(201,148,58,0.08)", padding: "3px 8px" }}
              >
                {item.ext}
              </span>
              <div>
                <p className="font-bold text-sm" style={{ color: "#ede0c4" }}>{item.name}</p>
                <p className="text-xs mt-0.5" style={{ color: "#7a6e5f" }}>{item.desc}</p>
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
