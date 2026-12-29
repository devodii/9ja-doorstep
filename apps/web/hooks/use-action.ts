import { toast } from "@9ja-doorstep/shared-ui";
import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

import { execute } from "@/lib/action-handler";

export function useAction<TArgs, TResult>(
  actionFn: (args: TArgs) => Promise<TResult>,
  options: {
    onSuccess?: (data: TResult, args: TArgs) => void;
    invalidate?: QueryKey[];
    successMsg?: string;
  } = {}
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (args: TArgs) => execute(actionFn(args)),
    onSuccess: async (data, args) => {
      await Promise.all((options.invalidate ?? []).map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (options.successMsg) toast.success(options.successMsg);
      options.onSuccess?.(data, args);
    },
    onError: (error) => toast.error(error.message),
  });
}
