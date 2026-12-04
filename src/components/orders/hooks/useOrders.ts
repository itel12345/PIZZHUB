// src/components/orders/hooks/useOrders.ts
//
// List counterpart to useOrder.ts — same Bearer-token fetch pattern,
// but no polling (a list of historical orders has no "wait for the
// webhook" moment the way a single freshly-placed order does).

"use client";

import { useCallback, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/hooks/useAuth";
import { privateKey, useCachedResource } from "@/lib/client-cache";
import { getStoredAuthToken } from "@/components/auth";
import type { Order } from "./useOrder";

const PAGE_SIZE = 10;

interface UseOrdersResult {
  orders: Order[];
  total: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  /** True only for a genuine fetch failure — distinct from "zero
   * orders", which is a normal, valid empty state, not an error. */
  hasError: boolean;
  goToPage: (page: number) => void;
  retry: () => void;
}

export function useOrders(): UseOrdersResult {
  const [page, setPage] = useState(1);
  const { user } = useAuth();

  // Per-user, per-page cache entry: a revisit renders the last list
  // immediately and refreshes it in the background; the skeleton is for the
  // first load only.
  const key = user ? privateKey(user.id, `orders:page:${page}:${PAGE_SIZE}`) : null;
  const { data, error, isLoading, refresh } = useCachedResource<{ orders: Order[]; total: number }>(
    key,
    async () => {
      const token = getStoredAuthToken();
      const response = await fetch(`/api/orders?page=${page}&pageSize=${PAGE_SIZE}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error(`orders ${response.status}`);
      return (await response.json()) as { orders: Order[]; total: number };
    }
  );

  const retry = useCallback(() => void refresh(), [refresh]);
  const goToPage = useCallback((nextPage: number) => {
    setPage(nextPage < 1 ? 1 : nextPage);
  }, []);

  const orders = useMemo(() => data?.orders ?? [], [data]);
  const total = data?.total ?? 0;
  const hasError = data === undefined && error !== null;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return { orders, total, page, totalPages, isLoading, hasError, goToPage, retry };
}
