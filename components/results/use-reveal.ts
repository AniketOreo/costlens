"use client";

import { useEffect, useRef } from "react";

/**
 * Holds a section's entrance until it is about to scroll into view, so it isn't over before anyone sees it.
 * Give the element `data-reveal`; this adds `data-play` once, when its top comes within 15% of the screen.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.play = "";
      observer.disconnect();
    }, { rootMargin: "0px 0px 15% 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return ref;
}
