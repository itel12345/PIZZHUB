// src/components/notifications/hooks/useNotifications.ts
//
// Same Bearer-token fetch pattern as useOrders/useAddresses.

"use client";

import { useCallback, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/hooks/useAuth";
import { privateKey, resourceCache, useCachedResource } from "@/lib/client-cache";
import { getStoredAuthToken } from "@/components/auth";
import type { NotificationDTO } from "@/lib/notifications";

export type Notification = NotificationDTO;

const PAGE_SIZE = 20;

function authHeaders(): HeadersInit {
  const token = getStoredAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

interface UseNotificationsResult {
  notifications: Notification[];
  total: number;
  unreadCount: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  hasError: boolean;
  goToPage: (page: number) => void;
  retry: () => void;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

interface NotificationsPageData {
  notifications: Notification[];
  total: number;
  unreadCount: number;
}

export function useNotifications(): UseNotificationsResult {
  const [page, setPage] = useState(1);
  const { user } = useAuth();

  const key = user ? privateKey(user.id, `notifications:page:${page}:${PAGE_SIZE}`) : null;
  const { data, error, isLoading, refresh } = useCachedResource<NotificationsPageData>(key, async () => {
    const response = await fetch(`/api/notifications?page=${page}&pageSize=${PAGE_SIZE}`, {
      headers: authHeaders(),
    });
    if (!response.ok) throw new Error(`notifications ${response.status}`);
    return (await response.json()) as NotificationsPageData;
  });

  const retry = useCallback(() => void refresh(), [refresh]);
  const goToPage = useCallback((nextPage: number) => {
    setPage(nextPage < 1 ? 1 : nextPage);
  }, []);

  const notifications = useMemo(() => data?.notifications ?? [], [data]);
  const total = data?.total ?? 0;
  const unreadCount = data?.unreadCount ?? 0;
  const hasError = data === undefined && error !== null;

  // Mutations patch the cached page, so every consumer updates together.
  const patch = useCallback(
    (update: (current: NotificationsPageData) => NotificationsPageData) => {
      if (!key) return;
      const current = resourceCache.get<NotificationsPageData>(key)?.data;
      if (current) resourceCache.setData(key, update(current));
    },
    [key]
  );

  const markAsRead = useCallback(
    async (id: string) => {
      const response = await fetch(`/api/notifications/${id}`, { method: "PATCH", headers: authHeaders() });
      if (!response.ok) return;
      patch((c) => ({
        ...c,
        notifications: c.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        unreadCount: Math.max(0, c.unreadCount - (c.notifications.find((n) => n.id === id && !n.isRead) ? 1 : 0)),
      }));
    },
    [patch]
  );

  const markAllAsRead = useCallback(async () => {
    const response = await fetch("/api/notifications", { method: "PATCH", headers: authHeaders() });
    if (!response.ok) return;
    patch((c) => ({ ...c, notifications: c.notifications.map((n) => ({ ...n, isRead: true })), unreadCount: 0 }));
  }, [patch]);

  const deleteNotification = useCallback(
    async (id: string) => {
      const response = await fetch(`/api/notifications/${id}`, { method: "DELETE", headers: authHeaders() });
      if (!response.ok) return;
      patch((c) => {
        const target = c.notifications.find((n) => n.id === id);
        return {
          notifications: c.notifications.filter((n) => n.id !== id),
          total: Math.max(0, c.total - 1),
          unreadCount: Math.max(0, c.unreadCount - (target && !target.isRead ? 1 : 0)),
        };
      });
    },
    [patch]
  );

  const clearAll = useCallback(async () => {
    const response = await fetch("/api/notifications", { method: "DELETE", headers: authHeaders() });
    if (!response.ok) return;
    patch(() => ({ notifications: [], total: 0, unreadCount: 0 }));
  }, [patch]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return {
    notifications,
    total,
    unreadCount,
    page,
    totalPages,
    isLoading,
    hasError,
    goToPage,
    retry,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
  };
}