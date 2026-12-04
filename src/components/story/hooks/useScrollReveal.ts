"use client";

import { useRef } from "react";

/**
 * Kept for API compatibility. Content used to stay hidden (opacity 0) until
 * scrolled into view, which read as blank sections and late pop-in. It is
 * now visible from the first paint; the IntersectionObserver is gone.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _options?: IntersectionObserverInit
) {
  const ref = useRef<T | null>(null);
  return { ref, isVisible: true };
}
