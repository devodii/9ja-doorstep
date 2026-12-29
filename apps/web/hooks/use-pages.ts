import * as React from "react";

const PAGE = 10;

export function usePages<T>(rows: T[] = []) {
  const [page, setPage] = React.useState(0);
  const last = Math.max(0, Math.ceil(rows.length / PAGE) - 1);
  const current = Math.min(page, last);

  return {
    data: rows.slice(current * PAGE, (current + 1) * PAGE),
    pagination:
      last === 0
        ? undefined
        : {
            hasPrevious: current > 0,
            hasNext: current < last,
            onPrevious: () => setPage(current - 1),
            onNext: () => setPage(current + 1),
            label: `Page ${current + 1} of ${last + 1} · ${rows.length} in total`,
          },
  };
}
