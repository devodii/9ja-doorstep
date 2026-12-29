"use client";

import * as React from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { retrieveEvents } from "@/actions/order";
import { execute } from "@/lib/action-handler";

export function useOrderFeed() {
  const queryClient = useQueryClient();
  const cursor = React.useRef<number | undefined>(undefined);
  const [fresh, setFresh] = React.useState<string[]>([]);

  useQuery({
    queryKey: ["order-feed"],
    refetchInterval: 5000,
    queryFn: async () => {
      const after = cursor.current;
      const feed = await execute(retrieveEvents(after === undefined ? undefined : { after }));
      cursor.current = feed.nextCursor;
      if (after !== undefined && feed.data.length) {
        await queryClient.invalidateQueries({ queryKey: ["orders"] });
        setFresh(feed.data.map((event) => event.orderRef));
        setTimeout(() => setFresh([]), 3000);
      }

      return feed.nextCursor;
    },
  });

  return fresh;
}
