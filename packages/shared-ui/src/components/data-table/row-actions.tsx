"use client";

import { DotsThreeIcon, type Icon } from "@phosphor-icons/react";

import { Button } from "../../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../ui/dropdown-menu";

export type RowAction = { label: string; icon?: Icon; destructive?: boolean; onSelect: () => void };

export function RowActions({ actions }: { actions: RowAction[] }) {
  return (
    <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Row actions">
            <DotsThreeIcon weight="bold" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {actions.map(({ label, icon: IconComponent, destructive, onSelect }) => (
            <DropdownMenuItem key={label} variant={destructive ? "destructive" : "default"} onSelect={onSelect}>
              {IconComponent && <IconComponent />}
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
