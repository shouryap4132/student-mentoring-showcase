import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";

/* Apple-style momentum smooth-scrolling, scoped to the marketing pages.
   Dashboards keep native scroll (they have their own scroll regions).
   Lenis drives the real document scroll, so framer-motion's useScroll —
   and therefore the hero's scroll-locked 3D camera — reads the smoothed
   value automatically. */

const SMOOTH_ROUTES = ["/", "/about", "/contact", "/signup", "/login"];

export default function SmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!SMOOTH_ROUTES.includes(pathname)) return;

    const lenis = new Lenis({
      lerp: 0.085,          // weight of the momentum (lower = heavier glide)
      wheelMultiplier: 1,
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // Start each route at the top, unsmoothed.
    window.scrollTo(0, 0);

    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [pathname]);

  return null;
}
