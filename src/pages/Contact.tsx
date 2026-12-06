export default function Contact() {
  return (
    <div
      className="min-h-screen px-8 md:px-14 pt-36 pb-24"
      style={{ background: "#0c0b08", color: "#ede0c4" }}
    >
      <div className="max-w-2xl mx-auto text-center">
        <h1 className="font-playfair font-bold leading-tight" style={{ fontSize: "clamp(2.8rem,7vw,6rem)" }}>
          Get in <span className="italic" style={{ color: "#c9943a" }}>touch.</span>
        </h1>
        <p className="font-satoshi mt-6 text-base leading-relaxed mx-auto max-w-md" style={{ color: "rgba(237,224,196,0.65)" }}>
          Student Mentoring closed in October 2026 and is no longer matching tutors and students.
          For questions about how it was built, reach me on GitHub.
        </p>
        <a
          href="https://github.com/shouryap4132"
          className="inline-block mt-10 font-playfair text-xl underline underline-offset-4"
        >
          github.com/shouryap4132
        </a>
      </div>
    </div>
  );
}
