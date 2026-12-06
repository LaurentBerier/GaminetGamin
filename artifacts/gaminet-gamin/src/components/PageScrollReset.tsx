import { useLayoutEffect } from "react";
import { useLocation } from "wouter";

/** Mount inside Suspense so scrolling happens after the destination page renders. */
export function PageScrollReset() {
  const [location] = useLocation();

  useLayoutEffect(() => {
    if (window.location.hash) {
      const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      if (target) {
        target.scrollIntoView({ behavior: "instant", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location]);

  return null;
}
