"use client";

import { useMemo, useState, useCallback } from "react";
import { useCachedResource } from "@/lib/client-cache";
import { MENU_KEY, MENU_PERSIST_KEY, fetchMenu, isPizzaList } from "../menuResource";
import type { Pizza, PizzaCategory } from "@/lib/pizza";

// Re-exported so existing call sites (`import type { Pizza } from
// "../hooks/useMenuFilters"`) keep working unchanged — the actual
// definitions now live in src/lib/pizza.ts alongside the DB mapper.
export type { Pizza, PizzaCategory };

export type SortOption =
  | "recommended"
  | "price-asc"
  | "price-desc"
  | "rating"
  | "newest";

export const CATEGORIES: Array<PizzaCategory | "All"> = [
  "All",
  "Classic",
  "Signature",
  "Spicy",
  "Vegetarian",
  "Desserts",
  "Drinks",
];

const PAGE_SIZE = 8;

export function useMenuFilters() {
  // Cached, revalidated in the background: `loading` is true ONLY when
  // there is nothing cached to show yet.
  const { data, error, isLoading, refresh } = useCachedResource<Pizza[]>(MENU_KEY, fetchMenu, {
    persistKey: MENU_PERSIST_KEY,
    validate: isPizzaList,
    staleMs: 15_000,
  });
  const pizzas = useMemo(() => data ?? [], [data]);
  const loading = isLoading;
  // A genuine failure is surfaced, never shown as "no pizzas match".
  const loadError = data === undefined && error !== null;

  const [search, setSearch] = useState("");
  const [category, setCategory] =
    useState<(typeof CATEGORIES)[number]>("All");
  const [sort, setSort] =
    useState<SortOption>("recommended");
  const [visibleCount, setVisibleCount] =
    useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    let result = pizzas;

    if (category !== "All") {
      result = result.filter(
        (pizza) => pizza.category === category
      );
    }

    const query = search.trim().toLowerCase();

    if (query) {
      result = result.filter(
        (pizza) =>
          pizza.name.toLowerCase().includes(query) ||
          pizza.ingredients.some((ingredient) =>
            ingredient.toLowerCase().includes(query)
          )
      );
    }

    const sorted = [...result];

    switch (sort) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;

      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;

      case "rating":
        sorted.sort((a, b) => b.rating - a.rating);
        break;

      case "newest":
        sorted.sort((a, b) => b.addedAt - a.addedAt);
        break;

      default:
        break;
    }

    return sorted;
  }, [pizzas, search, category, sort]);

  const visible = filtered.slice(0, visibleCount);

  const remaining =
    filtered.length - visible.length;

  const hasMore =
    visibleCount < filtered.length;

  const loadMore = useCallback(() => {
    setVisibleCount((count) => count + PAGE_SIZE);
  }, []);

  const updateSearch = useCallback((value: string) => {
    setSearch(value);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const updateCategory = useCallback(
    (value: (typeof CATEGORIES)[number]) => {
      setCategory(value);
      setVisibleCount(PAGE_SIZE);
    },
    []
  );

  const updateSort = useCallback(
    (value: SortOption) => {
      setSort(value);
      setVisibleCount(PAGE_SIZE);
    },
    []
  );

  return {
    loading,
    loadError,
    retry: refresh,
    search,
    category,
    sort,
    results: visible,
    totalCount: filtered.length,
    hasMore,
    remaining,
    setSearch: updateSearch,
    setCategory: updateCategory,
    setSort: updateSort,
    loadMore,
  };
}