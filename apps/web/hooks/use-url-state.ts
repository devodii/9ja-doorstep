"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function set(patch: Record<string, unknown>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      const empty = !value || (typeof value === "object" && !Object.keys(value).length);
      if (empty) next.delete(key);
      else next.set(key, typeof value === "string" ? value : JSON.stringify(value));
    }
    router.replace(`${pathname}?${next}`, { scroll: false });
  }

  function json<T>(key: string, fallback: T): T {
    try {
      return JSON.parse(params.get(key) ?? "") as T;
    } catch {
      return fallback;
    }
  }

  return { get: (key: string) => params.get(key) ?? "", json, set };
}
