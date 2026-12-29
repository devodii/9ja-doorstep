import type { Meta, StoryObj } from "@storybook/react-vite";

import { ChartPieSliceIcon, GearSixIcon, MopedIcon, PackageIcon, ReceiptIcon } from "@phosphor-icons/react";
import { ThemeProvider } from "next-themes";

import { AppShell, AppShellNavItem } from "./app-shell";
import { PageHeader } from "./page-header";
import { RiderScene } from "./rider-scene";

export default { title: "Components/AppShell" } satisfies Meta;

export const Staff: StoryObj = {
  render: () => (
    <ThemeProvider attribute="class">
      <div className="-m-6">
        <AppShell
          brand={<RiderScene mark still aria-hidden className="size-10" />}
          nav={[
            { label: "Board", icon: PackageIcon, active: true, badge: 12 },
            { label: "Riders", icon: MopedIcon },
            { label: "Settlements", icon: ReceiptIcon },
            { label: "Reports", icon: ChartPieSliceIcon },
            { label: "Settings", icon: GearSixIcon },
          ].map((item) => (
            <AppShellNavItem key={item.label} {...item} link={<a href="#" />} />
          ))}
        >
          <PageHeader title="Board" description="Port Harcourt · today" />
        </AppShell>
      </div>
    </ThemeProvider>
  ),
};
