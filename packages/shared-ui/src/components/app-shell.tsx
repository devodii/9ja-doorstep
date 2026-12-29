"use client";

import * as React from "react";

import type { Icon } from "@phosphor-icons/react";

import { Separator } from "../ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "../ui/sidebar";
import { ThemeToggle } from "./theme-toggle";

type AppShellProps = {
  brand: React.ReactNode;
  nav: React.ReactNode;
  footer?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
};

export function AppShell({ brand, nav, footer, actions, children }: AppShellProps) {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>{brand}</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu className="gap-1">{nav}</SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        {footer && <SidebarFooter>{footer}</SidebarFooter>}
        <SidebarRail />
      </Sidebar>
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur md:px-5">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4!" />
          <div className="ml-auto flex items-center gap-2">
            {actions}
            <ThemeToggle />
          </div>
        </header>
        <div className="flex-1 space-y-5 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function AppShellNavItem({
  icon: IconComponent,
  label,
  active,
  badge,
  link,
}: {
  icon: Icon;
  label: string;
  active?: boolean;
  badge?: React.ReactNode;
  link: React.ReactElement;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={label} className="h-9">
        {React.cloneElement(
          link,
          undefined,
          <IconComponent weight={active ? "fill" : "duotone"} className="size-4.5!" />,
          <span>{label}</span>
        )}
      </SidebarMenuButton>
      {badge !== undefined && <SidebarMenuBadge>{badge}</SidebarMenuBadge>}
    </SidebarMenuItem>
  );
}
