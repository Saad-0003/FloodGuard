"use client";

import { useEffect, useState } from "react";

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  sanitize?: (value: unknown) => T,
) {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        setValue(sanitize ? sanitize(parsed) : (parsed as T));
      }
    } catch {
      // Corrupt or unavailable storage is ignored; the default remains in use.
    }
    setHydrated(true);
  }, [key, sanitize]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage may be full or blocked — the UI keeps working in memory.
    }
  }, [key, value, hydrated]);

  return [value, setValue, hydrated] as const;
}
