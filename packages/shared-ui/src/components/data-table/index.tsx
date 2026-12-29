"use client";

import * as React from "react";

import { ArrowDownIcon, ArrowUpIcon, ArrowsDownUpIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { type ColumnDef, type SortingState, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { cn } from "cn";

import { type MixinProps, splitProps } from "../../lib/mixin";
import { Button } from "../../ui/button";
import { Checkbox } from "../../ui/checkbox";
import { Skeleton } from "../../ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../ui/table";
import { EmptyState } from "../empty-state";

export type { ColumnDef, SortingState } from "@tanstack/react-table";
export * from "./filter-bar";
export * from "./row-actions";

export type Pagination = {
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  label?: React.ReactNode;
};

type DataTableProps<TData> = MixinProps<"row", React.ComponentProps<typeof TableRow>> &
  MixinProps<"cell", React.ComponentProps<typeof TableCell>> &
  MixinProps<"container", React.ComponentProps<"div">> & {
    columns: ColumnDef<TData>[];
    data: TData[];
    getRowId: (row: TData) => string;
    isLoading?: boolean;
    empty?: React.ReactNode;
    sorting?: SortingState;
    onSortingChange?: (sorting: SortingState) => void;
    pagination?: Pagination;
    selected?: string[];
    onSelectedChange?: (ids: string[]) => void;
    onRowClick?: (row: TData) => void;
    getRowClassName?: (row: TData) => string | undefined;
    renderCard?: (row: TData) => React.ReactNode;
  };

export function DataTable<TData>({
  columns,
  data,
  getRowId,
  isLoading,
  empty = <EmptyState title="Nothing here yet" />,
  sorting = [],
  onSortingChange,
  pagination,
  selected = [],
  onSelectedChange,
  onRowClick,
  getRowClassName,
  renderCard,
  ...mixProps
}: DataTableProps<TData>) {
  const { row, cell, container } = splitProps(mixProps, "row", "cell", "container");

  const table = useReactTable({
    data,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    enableSorting: !!onSortingChange,
    state: { sorting },
    onSortingChange: (updater) => onSortingChange?.(typeof updater === "function" ? updater(sorting) : updater),
  });

  const rows = table.getRowModel().rows;
  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const toggle = (id: string) =>
    onSelectedChange?.(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

  return (
    <div {...container} className={cn("space-y-3", container.className)}>
      {!isLoading && rows.length === 0 ? (
        <div className="rounded-xl border bg-card">{empty}</div>
      ) : (
        <>
          {renderCard && (
            <div className="space-y-2 md:hidden">
              {isLoading
                ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
                : rows.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => onRowClick?.(r.original)}
                      className={cn(
                        "rounded-xl border bg-card p-4",
                        onRowClick && "cursor-pointer active:bg-muted",
                        getRowClassName?.(r.original)
                      )}
                    >
                      {renderCard(r.original)}
                    </div>
                  ))}
            </div>
          )}
          <div className={cn("overflow-hidden rounded-xl border bg-card", renderCard && "hidden md:block")}>
            <Table>
              <TableHeader className="bg-muted/50">
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id} className="hover:bg-transparent">
                    {onSelectedChange && (
                      <TableHead className="w-10 pl-4">
                        <Checkbox
                          aria-label="Select all"
                          checked={allSelected}
                          onCheckedChange={() => onSelectedChange(allSelected ? [] : rows.map((r) => r.id))}
                        />
                      </TableHead>
                    )}
                    {group.headers.map((header) => {
                      const sorted = header.column.getIsSorted();
                      const SortIcon =
                        sorted === "asc" ? ArrowUpIcon : sorted === "desc" ? ArrowDownIcon : ArrowsDownUpIcon;
                      const content = flexRender(header.column.columnDef.header, header.getContext());

                      return (
                        <TableHead key={header.id} className="px-3 text-xs font-medium text-muted-foreground">
                          {header.column.getCanSort() ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className="flex cursor-pointer items-center gap-1 hover:text-foreground"
                            >
                              {content}
                              <SortIcon className={cn("size-3", !sorted && "opacity-40")} />
                            </button>
                          ) : (
                            content
                          )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: 6 }, (_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: columns.length + (onSelectedChange ? 1 : 0) }, (_, j) => (
                          <TableCell key={j} className="px-3 py-4">
                            <Skeleton className="h-4" style={{ width: `${45 + ((i * 7 + j * 17) % 50)}%` }} />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  : rows.map((r) => (
                      <TableRow
                        key={r.id}
                        {...row}
                        data-state={selected.includes(r.id) ? "selected" : undefined}
                        onClick={() => onRowClick?.(r.original)}
                        className={cn(onRowClick && "cursor-pointer", row.className, getRowClassName?.(r.original))}
                      >
                        {onSelectedChange && (
                          <TableCell className="pl-4" onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              aria-label="Select row"
                              checked={selected.includes(r.id)}
                              onCheckedChange={() => toggle(r.id)}
                            />
                          </TableCell>
                        )}
                        {r.getVisibleCells().map((c) => (
                          <TableCell key={c.id} {...cell} className={cn("px-3 py-3", cell.className)}>
                            {flexRender(c.column.columnDef.cell, c.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
      {pagination && (rows.length > 0 || pagination.hasPrevious) && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{pagination.label}</p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!pagination.hasPrevious}
              onClick={pagination.onPrevious}
            >
              <CaretLeftIcon />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!pagination.hasNext}
              onClick={pagination.onNext}
            >
              Next
              <CaretRightIcon />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
