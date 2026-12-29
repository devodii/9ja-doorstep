"use client";

import * as React from "react";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { Page, PageParams } from "@/lib/query";

export function useCursorQuery<T>(
  key: unknown[],
  queryFn: (page: PageParams) => Promise<Page<T>>,
  { limit = 25 }: { limit?: number } = {}
) {
  const scope = JSON.stringify(key);
  const [state, setState] = React.useState<{ scope: string; cursors: string[] }>({ scope, cursors: [] });
  const cursors = state.scope === scope ? state.cursors : [];
  const cursor = cursors.at(-1) ?? null;

  const query = useQuery({
    queryKey: [...key, cursor],
    queryFn: () => queryFn({ limit, cursor }),
    placeholderData: keepPreviousData,
  });
  const next = query.data?.nextCursor;

  return {
    data: query.data?.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    pagination: {
      hasPrevious: cursors.length > 0,
      hasNext: !!next,
      onPrevious: () => setState({ scope, cursors: cursors.slice(0, -1) }),
      onNext: () => next && setState({ scope, cursors: [...cursors, next] }),
      label: `Page ${cursors.length + 1}`,
    },
  };
}
