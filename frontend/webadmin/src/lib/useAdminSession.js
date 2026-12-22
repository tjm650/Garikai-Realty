"use client";

import { useCallback, useEffect, useState } from "react";

export function useAdminSession() {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      const payload = await response.json();
      setAdmin(response.ok ? payload.admin || null : null);
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
    } finally {
      setAdmin(null);
    }
  }, []);

  return {
    admin,
    loading,
    refresh,
    signOut,
    displayName: admin?.displayName || "Administrator",
    adminEmail: admin?.email || "",
    adminId: admin?.adminId || "",
    role: admin?.role || null,
  };
}
