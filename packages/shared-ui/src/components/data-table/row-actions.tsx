"use client";

import { type Icon, ListIcon } from "@phosphor-icons/react";

import { Button } from "../../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../ui/dropdown-menu";

export type RowAction = { label: string; icon?: Icon; destructive?: boolean; href?: string; onSelect?: () => void };

export function RowActions({ actions, label = "Row actions" }: { actions: RowAction[]; label?: string }) {
  return (
    <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon-lg" aria-label={label}>
            <ListIcon weight="bold" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {actions.map(({ label, icon: IconComponent, destructive, href, onSelect }) => {
            const content = (
              <>
                {IconComponent && <IconComponent />}
                {label}
              </>
            );

            return (
              <DropdownMenuItem
                key={label}
                asChild={!!href}
                variant={destructive ? "destructive" : "default"}
                onSelect={onSelect}
                className="py-2.5"
              >
                {href ? <a href={href}>{content}</a> : content}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
