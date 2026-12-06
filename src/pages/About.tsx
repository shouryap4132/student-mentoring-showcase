import { motion } from "framer-motion";
import { Link } from "react-router-dom";

export default function About() {
  return (
    <main className="min-h-screen pt-24 pb-32" style={{ background: "#0c0b08", color: "#ede0c4" }}>

      {/* Hero — left-aligned, not centered */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="px-8 md:px-14 max-w-5xl"
      >
        <p className="annotation mb-4" style={{ opacity: 0.4 }}>Who we are</p>
        <h1 className="font-playfair font-bold leading-tight" style={{ fontSize: "clamp(3rem,8vw,7rem)", color: "#ede0c4" }}>
          Our<br /><span className="italic" style={{ color: "#c9943a" }}>Mission.</span>
        </h1>
        <p className="mt-8 text-lg leading-relaxed max-w-2xl" style={{ color: "rgba(237,224,196,0.55)" }}>
          We connect students with tutors who've just conquered the same path —
          not distant experts, but peers who remember exactly what it was like to be where you are now.
        </p>
      </motion.div>

      {/* Rule */}
      <div className="mx-8 md:mx-14 mt-16 mb-16" style={{ height: 1, background: "rgba(237,224,196,0.08)" }} />

      {/* Story section */}
      <section className="px-8 md:px-14 max-w-5xl space-y-6">
        <p className="annotation" style={{ opacity: 0.35 }}>01 — Our Story</p>
        <h2 className="font-playfair font-bold text-4xl" style={{ color: "#ede0c4" }}>
          Built from frustration.<br />
          <span className="italic font-normal" style={{ color: "rgba(237,224,196,0.5)" }}>Made with intention.</span>
        </h2>
        <p className="leading-relaxed max-w-2xl" style={{ color: "rgba(237,224,196,0.55)" }}>
          Built in 2026, Student Mentoring started as a response to a simple observation:
          the best help a struggling student can get is from someone who figured it out six months ago —
          not a professional decades removed from the material. We built the infrastructure.
          Students built the rest.
        </p>
      </section>

      <div className="mx-8 md:mx-14 mt-16 mb-16" style={{ height: 1, background: "rgba(237,224,196,0.08)" }} />

      {/* Values — 3 left-aligned items with amber numbering */}
      <section className="px-8 md:px-14 max-w-5xl">
        <p className="annotation mb-10" style={{ opacity: 0.35 }}>02 — What we believe</p>
        <div className="space-y-12">
          {[
            { n: "01", h: "Proximity is the point.", b: "A tutor who aced AP Calc last year understands the confusion in a way a professor never will." },
            { n: "02", h: "Free, always.", b: "Students don't pay for sessions. Ever. It ran on volunteer hours and community." },
            { n: "03", h: "Accountability matters.", b: "Hours are logged, sessions are tracked, progress is real. We hold each other to standards." },
          ].map(({ n, h, b }) => (
            <div key={n} className="flex gap-8 md:gap-14 items-start">
              <span className="font-playfair font-bold shrink-0" style={{ fontSize: "3rem", color: "rgba(237,224,196,0.08)", lineHeight: 1 }}>{n}</span>
              <div>
                <h3 className="font-playfair font-bold text-2xl mb-2" style={{ color: "#ede0c4" }}>{h}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(237,224,196,0.5)" }}>{b}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-8 md:mx-14 mt-16 mb-16" style={{ height: 1, background: "rgba(237,224,196,0.08)" }} />

      {/* CTA — typographic only */}
      <section className="px-8 md:px-14 max-w-3xl">
        <h2 className="font-playfair font-bold leading-tight" style={{ fontSize: "clamp(2.5rem,6vw,5rem)", color: "#ede0c4" }}>
          Ready to join?
        </h2>
        <div className="flex gap-4 mt-8">
          <Link
            to="/signup"
            className="px-8 py-4 font-black text-xs uppercase tracking-widest"
            style={{ background: "#c9943a", color: "#0c0b08" }}
          >
            Get Started →
          </Link>
          <Link
            to="/contact"
            className="px-8 py-4 font-black text-xs uppercase tracking-widest border"
            style={{ borderColor: "rgba(237,224,196,0.15)", color: "rgba(237,224,196,0.6)", background: "transparent" }}
          >
            Contact Us
          </Link>
        </div>
      </section>
    </main>
  );
}
