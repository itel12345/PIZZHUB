"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

import DishCard from "./DishCard";
import { CATEGORIES } from "@/components/menu/hooks/useMenuFilters";
import type { Pizza, PizzaCategory } from "@/lib/pizza";
import styles from "./TopRated.module.css";

const MAX_ITEMS = 8;
const GAP_PX = 24;

interface TopRatedProps {
  pizzas: Pizza[];
  /** True when the server could not read the menu. */
  failed?: boolean;
}

/** Highest-rated dishes, filterable by the categories that actually exist. */
export default function TopRated({ pizzas, failed = false }: TopRatedProps) {
  const [category, setCategory] = useState<PizzaCategory | "All">("All");
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const trackRef = useRef<HTMLUListElement | null>(null);

  const categories = useMemo(
    () => CATEGORIES.filter((c) => c === "All" || pizzas.some((p) => p.category === c)),
    [pizzas]
  );

  const visible = useMemo(
    () =>
      pizzas
        .filter((p) => category === "All" || p.category === category)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, MAX_ITEMS),
    [pizzas, category]
  );

  const updateArrows = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setCanPrev(track.scrollLeft > 4);
    setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollLeft = 0;
    const frame = window.requestAnimationFrame(updateArrows);
    window.addEventListener("resize", updateArrows);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updateArrows);
    };
  }, [visible, updateArrows]);

  const scrollByPage = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * (track.clientWidth + GAP_PX), behavior: "smooth" });
  };

  return (
    <section className={styles.section} aria-labelledby="top-rated-heading">
      <div className={styles.head}>
        <div>
          <h2 id="top-rated-heading" className={styles.heading}>Top Rated</h2>
          <p className={styles.sub}>Our most loved dishes, straight from the menu.</p>
        </div>
        <Link href="/menu" className={styles.seeAll}>See full menu</Link>
      </div>

      {categories.length > 2 && (
        <div className={styles.chips} role="tablist" aria-label="Filter top rated by category">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={c === category}
              className={`${styles.chip} ${c === category ? styles.chipActive : ""}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {failed && (
        <p role="alert" className={styles.message}>
          We couldn&apos;t load the menu right now. <Link href="/menu" className={styles.inlineLink}>Try the menu page</Link>.
        </p>
      )}
      {!failed && visible.length === 0 && <p className={styles.message}>No dishes in this category yet.</p>}

      {visible.length > 0 && (
        <div className={styles.carousel}>
          <button type="button" className={`${styles.arrow} ${styles.arrowPrev}`} onClick={() => scrollByPage(-1)} disabled={!canPrev} aria-label="Previous dishes">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <ul ref={trackRef} className={styles.track} onScroll={updateArrows}>
            {visible.map((pizza, index) => (
              <li key={pizza.id} className={styles.slide}>
                <DishCard pizza={pizza} eager={index < 4} />
              </li>
            ))}
          </ul>
          <button type="button" className={`${styles.arrow} ${styles.arrowNext}`} onClick={() => scrollByPage(1)} disabled={!canNext} aria-label="Next dishes">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      )}
    </section>
  );
}
