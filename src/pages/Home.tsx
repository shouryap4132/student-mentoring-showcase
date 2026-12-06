import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
  useVelocity,
  useAnimationFrame,
  useMotionTemplate,
  type Variants,
} from "framer-motion";

// ─── Typed variants ───────────────────────────────────────────────────────────

const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.9 } },
};

const slideUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7 } },
};

const staggerSlow: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

// ─── Data ────────────────────────────────────────────────────────────────────

const TICKER = [
  "Calculus", "Physics", "Chemistry", "Biology", "English",
  "History", "Economics", "SAT Prep", "Statistics", "Algebra",
  "Computer Science", "Writing", "Psychology", "Spanish", "AP Physics",
];

const STEPS = [
  {
    num: "01", label: "Browse", align: "left" as const,
    title: "Find who you need.",
    body: "Filter by subject, grade, and availability. Every tutor passed the material — recently. That matters.",
  },
  {
    num: "02", label: "Connect", align: "right" as const,
    title: "Talk before you commit.",
    body: "Message directly, ask questions, schedule a session. No middlemen. No forms. Just two students.",
  },
  {
    num: "03", label: "Grow", align: "left" as const,
    title: "Track what's working.",
    body: "Log your sessions, watch your hours accumulate, see real progress. Your tutor sees it too.",
  },
];

const CATALOGUE = [
  { category: "Mathematics", subjects: ["Calculus I & II", "Linear Algebra", "Statistics", "Pre-Calculus", "Algebra"] },
  { category: "Sciences",    subjects: ["Biology", "Chemistry", "Physics", "AP Sciences", "Environmental"] },
  { category: "Humanities",  subjects: ["English & Writing", "History", "Economics", "Psychology", "Philosophy"] },
  { category: "Test Prep",   subjects: ["SAT / ACT", "AP Exams", "Subject Tests", "College Essays"] },
  { category: "Languages",   subjects: ["Spanish", "French", "Mandarin", "Latin"] },
  { category: "Technology",  subjects: ["Programming", "Computer Science", "Data Science", "Web Dev"] },
];

// ─── Velocity ticker ─────────────────────────────────────────────────────────

function SubjectTicker() {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const velFactor = useTransform(smooth, [0, 1000], [0, 5], { clamp: false });
  const x = useSpring(baseX, { damping: 60, stiffness: 200 });
  const dir = useRef<number>(1);

  useAnimationFrame((_, delta) => {
    let move = dir.current * -24 * (delta / 1000);
    if (velFactor.get() < 0) dir.current = -1;
    else if (velFactor.get() > 0) dir.current = 1;
    move += dir.current * move * velFactor.get();
    baseX.set(baseX.get() + move);
  });

  const repeated = [...TICKER, ...TICKER, ...TICKER];

  return (
    <div className="overflow-hidden py-5 border-y rule">
      <motion.div style={{ x }} className="flex whitespace-nowrap">
        {repeated.map((s, i) => (
          <span key={i} className="inline-flex items-center gap-6 px-5 annotation">
            {s}
            <span className="w-px h-3 flex-shrink-0" style={{ background: "rgba(201, 148, 58, 0.4)" }} />
          </span>
        ))}
      </motion.div>
    </div>
  );
}

// ─── Count-up ─────────────────────────────────────────────────────────────────

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const v = useMotionValue(0);
  const spring = useSpring(v, { duration: 2000, bounce: 0 });
  const display = useTransform(spring, (n) => Math.floor(n).toLocaleString() + suffix);

  useEffect(() => { if (inView) v.set(to); }, [inView, to, v]);

  // Reserve the final width with an invisible placeholder so the surrounding
  // text never reflows while the number animates up from zero.
  return (
    <span
      ref={ref}
      className="tabular-nums"
      style={{ display: "inline-block", position: "relative", textAlign: "left" }}
    >
      <span aria-hidden style={{ visibility: "hidden" }}>
        {to.toLocaleString() + suffix}
      </span>
      <motion.span style={{ position: "absolute", left: 0, top: 0, whiteSpace: "nowrap" }}>
        {display}
      </motion.span>
    </span>
  );
}

// ─── Home ─────────────────────────────────────────────────────────────────────

export default function Home() {
  // A soft amber glow trails the cursor across the hero — the one interactive
  // flourish, kept subtle and tasteful.
  const gx = useSpring(useMotionValue(-400), { damping: 28, stiffness: 80 });
  const gy = useSpring(useMotionValue(200), { damping: 28, stiffness: 80 });
  const glow = useMotionTemplate`radial-gradient(540px circle at ${gx}px ${gy}px, rgba(201,148,58,0.11), transparent 62%)`;

  return (
    <main className="font-satoshi overflow-x-clip" style={{ background: "#0c0b08" }}>

      {/* ══ HERO — clean editorial, with a cursor-follow glow ═════════════════ */}
      <section
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          gx.set(e.clientX - r.left);
          gy.set(e.clientY - r.top);
        }}
        className="relative min-h-screen flex flex-col justify-between px-8 md:px-14 pt-32 pb-12 overflow-hidden"
      >
        {/* Cursor-follow amber glow */}
        <motion.div className="absolute inset-0 z-0 pointer-events-none" style={{ background: glow }} />
        {/* Static accent glow for depth */}
        <div
          className="absolute -top-48 -right-48 w-[42rem] h-[42rem] rounded-full pointer-events-none z-0"
          style={{ background: "radial-gradient(circle, rgba(201,148,58,0.05), transparent 70%)" }}
        />

        {/* Top annotation */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}
          className="relative z-10 flex items-center gap-5"
        >
          <span className="annotation">Student Mentoring</span>
          <span className="w-12 h-px border-t" style={{ borderColor: "rgba(237, 224, 196, 0.1)" }} />
          <span className="annotation">Archived project</span>
          <span className="hidden md:inline-flex items-center gap-5">
            <span className="w-12 h-px border-t" style={{ borderColor: "rgba(237, 224, 196, 0.1)" }} />
            <span className="annotation">2026</span>
          </span>
        </motion.div>

        {/* Giant headline — staggered fade + rise */}
        <motion.div
          variants={staggerSlow} initial="hidden" animate="visible"
          className="relative z-10 mt-auto mb-auto pt-16 pb-12 max-w-[90vw] md:max-w-[70vw]"
        >
          {(["Learn from", "someone who", ["gets it.", true]] as const).map((line, i) => {
            const text = Array.isArray(line) ? line[0] : line;
            const isAmber = Array.isArray(line) && line[1];
            return (
              <motion.h1
                key={i}
                variants={{
                  hidden: { y: 36, opacity: 0 },
                  visible: { y: 0, opacity: 1, transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } },
                }}
                className={`font-playfair font-medium leading-[0.95] tracking-[-0.03em] pb-[0.06em] ${isAmber ? "italic" : ""}`}
                style={{
                  fontSize: "clamp(3.4rem, 8.6vw, 9.5rem)",
                  color: isAmber ? "#c9943a" : "#ede0c4",
                }}
              >
                {text}
              </motion.h1>
            );
          })}
        </motion.div>

        {/* Bottom row — stats (left), tagline + CTAs (right) */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-10">

          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.7 }}
            className="flex items-end gap-8 md:gap-12"
          >
            {[
              { val: <CountUp to={4} />, label: "User roles", color: "#ede0c4" },
              { val: <CountUp to={8} />, label: "Database tables", color: "#ede0c4" },
              { val: "$0", label: "Always free", color: "#c9943a" },
            ].map(({ val, label, color }, idx) => (
              <div key={idx} className="flex items-end gap-8 md:gap-12">
                {idx > 0 && <div className="w-px h-10 self-end mb-2" style={{ background: "rgba(237, 224, 196, 0.1)" }} />}
                <div>
                  <p className="font-playfair font-bold tabular-nums" style={{ fontSize: "clamp(1.6rem, 2.8vw, 2.4rem)", color }}>
                    {val}
                  </p>
                  <p className="annotation mt-2">{label}</p>
                </div>
              </div>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: 1.1, duration: 0.8 }}
            className="md:text-right max-w-xs"
          >
            <p className="text-sm leading-relaxed mb-6" style={{ color: "#c9b99a" }}>
              Peer tutoring by students, for students. Real connection, lasting results — free, because education should have no gatekeepers.
            </p>
            <div className="flex gap-3 md:justify-end">
              <Link to="/signup">
                <motion.button
                  whileHover={{ y: -2, opacity: 0.9 }} whileTap={{ scale: 0.97 }}
                  className="px-7 py-3.5 font-black text-[10px] uppercase tracking-[0.25em]"
                  style={{ background: "#c9943a", color: "#0c0b08" }}
                >
                  Get started →
                </motion.button>
              </Link>
              <Link to="/signup">
                <motion.button
                  whileHover={{ y: -2, borderColor: "rgba(237,224,196,0.3)" }} whileTap={{ scale: 0.97 }}
                  className="px-7 py-3.5 border font-black text-[10px] uppercase tracking-[0.25em] transition-colors"
                  style={{ borderColor: "rgba(237,224,196,0.12)", color: "#c9b99a" }}
                >
                  Volunteer
                </motion.button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ══ TICKER ════════════════════════════════════════════════════════════ */}
      <SubjectTicker />

      {/* ══ HOW IT WORKS — editorial, not 3 equal cards ═══════════════════════ */}
      <section className="py-40 px-8 md:px-14">

        <motion.div
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="flex items-center gap-5 mb-28"
        >
          <span className="annotation" style={{ color: "#c9943a" }}>How it works</span>
          <span className="w-16 h-px" style={{ background: "rgba(201,148,58,0.4)" }} />
        </motion.div>

        <div className="space-y-36">
          {STEPS.map((step) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              {/* Giant background number — visual anchor */}
              <div
                className="absolute font-playfair font-black leading-none select-none pointer-events-none"
                style={{
                  fontSize: "clamp(9rem, 22vw, 26rem)",
                  color: "rgba(237, 224, 196, 0.035)",
                  lineHeight: 1,
                  top: "-2rem",
                  [step.align === "right" ? "right" : "left"]: "-1rem",
                }}
                aria-hidden
              >
                {step.num}
              </div>

              {/* Content block — positioned to contrast the background number */}
              <div
                className="relative z-10"
                style={{ marginLeft: step.align === "right" ? "auto" : undefined, maxWidth: "50ch",
                  paddingLeft: step.align === "left" ? "clamp(2rem, 8vw, 10rem)" : undefined,
                  paddingRight: step.align === "right" ? "clamp(2rem, 8vw, 10rem)" : undefined,
                  marginRight: step.align === "right" ? 0 : undefined,
                  textAlign: step.align === "right" ? "right" : "left",
                }}
              >
                <span className="annotation mb-4 block" style={{ color: "#c9943a" }}>
                  {step.num} — {step.label}
                </span>
                <h3 className="font-playfair text-cream font-bold leading-tight mb-5"
                  style={{ fontSize: "clamp(1.8rem, 3.2vw, 3rem)", color: "#ede0c4" }}>
                  {step.title}
                </h3>
                <p className="text-sm leading-loose" style={{ color: "#c9b99a" }}>
                  {step.body}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ══ STATEMENT — typographic mission prose ════════════════════════════ */}
      <section className="py-24 border-y" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
        <div className="px-8 md:px-14">
          <motion.div
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: 1 }}
          >
            <p className="font-playfair text-cream leading-tight"
              style={{ fontSize: "clamp(1.8rem, 4vw, 4.5rem)", color: "#ede0c4" }}>
              Taught by students. Zero cost.{" "}
              <span className="italic" style={{ color: "#c9b99a" }}>We mean it.</span>
            </p>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="text-sm leading-relaxed mt-10 max-w-md"
            style={{ color: "#c9b99a", marginLeft: "clamp(0rem, 35vw, 40rem)" }}
          >
            Learning should be accessible to every student regardless of zip code or income. Our tutors volunteer their expertise. Every session. Every time.
          </motion.p>
        </div>
      </section>

      {/* ══ SUBJECT INDEX — magazine catalogue ════════════════════════════════ */}
      <section className="py-40 px-8 md:px-14">

        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="flex items-center gap-5 mb-20">
          <span className="annotation" style={{ color: "#c9943a" }}>Subjects covered</span>
          <span className="w-16 h-px" style={{ background: "rgba(201,148,58,0.4)" }} />
          <span className="annotation">20+ disciplines</span>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-0">
          {CATALOGUE.map((cat, i) => (
            <motion.div
              key={cat.category}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.06 }}
              className="flex items-baseline justify-between py-6 border-b group cursor-default"
              style={{ borderColor: "rgba(237,224,196,0.08)", paddingRight: i % 2 === 0 ? "3rem" : "0", paddingLeft: i % 2 === 1 ? "3rem" : "0" }}
            >
              <span className="font-playfair font-bold text-xl transition-colors duration-300 group-hover:text-amber"
                style={{ color: "#ede0c4", fontSize: "clamp(1.1rem, 1.8vw, 1.5rem)" }}>
                {cat.category}
              </span>
              <span className="text-sm ml-6 text-right" style={{ color: "#7a6e5f" }}>
                {cat.subjects.slice(0, 3).join(" · ")}
                {cat.subjects.length > 3 && <span style={{ color: "#c9943a" }}> +{cat.subjects.length - 3}</span>}
              </span>
            </motion.div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="mt-14">
          <Link to="/signup">
            <motion.button
              whileHover={{ x: 5 }} whileTap={{ scale: 0.98 }}
              className="annotation flex items-center gap-3 hover:opacity-70 transition-opacity"
              style={{ color: "#c9943a" }}
            >
              <span className="w-8 h-px" style={{ background: "rgba(201,148,58,0.6)" }} />
              Find a tutor in your subject →
            </motion.button>
          </Link>
        </motion.div>
      </section>

      {/* ══ QUOTE — full-bleed editorial ════════════════════════════════════ */}
      <section className="py-36 border-t overflow-hidden" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 1.1 }}
          className="px-8 md:px-14"
        >
          <div className="font-playfair leading-none select-none mb-[-2rem] md:mb-[-4rem]"
            style={{ fontSize: "clamp(8rem, 18vw, 20rem)", color: "rgba(237, 224, 196, 0.04)" }}
            aria-hidden>
            "
          </div>
          <blockquote
            className="font-playfair italic leading-[1.1]"
            style={{ fontSize: "clamp(2rem, 4vw, 4.5rem)", color: "#ede0c4", maxWidth: "80vw" }}
          >
            The best teacher isn't the one who knows the most — it's the one who just figured it out{" "}
            <span className="not-italic" style={{ color: "#c9943a" }}>before you.</span>
          </blockquote>
          <motion.div
            initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
            transition={{ delay: 0.6 }}
            className="flex items-center gap-6 mt-10 ml-1"
          >
            <div className="w-12 h-px" style={{ background: "rgba(237,224,196,0.12)" }} />
            <span className="annotation">The student mentoring philosophy</span>
          </motion.div>
        </motion.div>
      </section>

      {/* ══ CTA — stark typographic close ════════════════════════════════════ */}
      <section className="py-36 px-8 md:px-14 border-t" style={{ borderColor: "rgba(237,224,196,0.08)" }}>
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerSlow}>

          <motion.span variants={slideUp} className="annotation block mb-3" style={{ color: "#c9943a" }}>
            Ready?
          </motion.span>

          <motion.h2
            variants={slideUp}
            className="font-playfair leading-[0.88] tracking-[-0.025em] mb-20"
            style={{ fontSize: "clamp(3.5rem, 8vw, 9rem)", color: "#ede0c4" }}
          >
            Start learning.<br />
            <span className="italic" style={{ color: "rgba(237,224,196,0.3)" }}>Or start teaching.</span>
          </motion.h2>

          <motion.div variants={slideUp} className="flex flex-col sm:flex-row gap-4 items-start">
            <Link to="/signup">
              <motion.button
                whileHover={{ opacity: 0.88 }} whileTap={{ scale: 0.97 }}
                className="px-10 py-4 font-black text-[10px] uppercase tracking-[0.3em]"
                style={{ background: "#c9943a", color: "#0c0b08" }}
              >
                Join as a student →
              </motion.button>
            </Link>
            <Link to="/signup">
              <motion.button
                whileHover={{ borderColor: "rgba(237,224,196,0.3)" }} whileTap={{ scale: 0.97 }}
                className="px-10 py-4 border font-black text-[10px] uppercase tracking-[0.3em] transition-colors"
                style={{ borderColor: "rgba(237,224,196,0.12)", color: "#c9b99a" }}
              >
                Become a tutor →
              </motion.button>
            </Link>
          </motion.div>

          <motion.p variants={fadeIn} className="annotation mt-10">
            Free for all students — always. No credit card. No catch.
          </motion.p>
        </motion.div>
      </section>

    </main>
  );
}
