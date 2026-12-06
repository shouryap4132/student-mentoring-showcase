import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="py-16 px-8 md:px-14" style={{ background: "#0a0906", borderTop: "1px solid rgba(237,224,196,0.06)" }}>
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">

          <div className="md:col-span-2">
            <Link to="/" className="block font-playfair italic font-bold text-2xl mb-4" style={{ color: "#ede0c4" }}>
              Student Mentoring.
            </Link>
            <p className="text-sm leading-relaxed max-w-xs" style={{ color: "rgba(237,224,196,0.35)" }}>
              Empowering the next generation through peer-to-peer academic excellence.
              Built by students, for students.
            </p>
          </div>

          <div>
            <p className="annotation mb-5" style={{ opacity: 0.35 }}>Platform</p>
            <ul className="space-y-3 text-sm">
              {[
                { label: "Find a Tutor", to: "/" },
                { label: "Our Story", to: "/about" },
                { label: "Join as a Tutor", to: "/signup" },
                { label: "Contact Support", to: "/contact" },
              ].map(({ label, to }) => (
                <li key={label}>
                  <Link to={to} className="transition-opacity hover:opacity-80" style={{ color: "rgba(237,224,196,0.4)" }}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="annotation mb-5" style={{ opacity: 0.35 }}>Connect</p>
            <ul className="space-y-3 text-sm">
              {[
                { label: "Built by Shourya Patel", href: "https://github.com/shouryap4132" },
              ].map(({ label, href }) => (
                <li key={label}>
                  <a href={href} className="transition-opacity hover:opacity-80" style={{ color: "rgba(237,224,196,0.4)" }}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div
          className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4"
          style={{ borderTop: "1px solid rgba(237,224,196,0.06)" }}
        >
          <p className="annotation" style={{ opacity: 0.2 }}>
            Archived in October 2026. Kept online as a portfolio project.
          </p>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="annotation transition-opacity hover:opacity-60"
            style={{ opacity: 0.35, color: "#ede0c4" }}
          >
            Back to top ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
