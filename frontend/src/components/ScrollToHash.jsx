import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * ScrollToHash — react-router v6 doesn't auto-scroll to URL hash anchors when
 * a route change carries one (e.g. clicking `/#shugify` from `/cinema`). This
 * effect-only component listens for location.hash and scrolls the matching
 * element into view once the destination page has rendered.
 */
export default function ScrollToHash() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    // Wait a tick for the destination page to mount its sections
    const id = hash.replace(/^#/, "");
    const tryScroll = (attempt = 0) => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (attempt < 10) {
        setTimeout(() => tryScroll(attempt + 1), 120);
      }
    };
    tryScroll();
  }, [pathname, hash]);

  return null;
}
