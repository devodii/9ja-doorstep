import { type QueryKey, type UseQueryOptions, useQuery } from "@tanstack/react-query";

import { execute } from "@/lib/action-handler";

export function useActionQuery<TResult>(
  queryKey: QueryKey,
  actionFn: () => Promise<TResult>,
  options: Omit<UseQueryOptions<TResult>, "queryKey" | "queryFn"> = {}
) {
  return useQuery({ ...options, queryKey, queryFn: () => execute(actionFn()) });
}
