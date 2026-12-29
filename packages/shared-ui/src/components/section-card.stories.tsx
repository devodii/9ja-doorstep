import { PackageIcon } from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { SectionCard } from "./section-card";

export default { title: "Components/SectionCard", component: SectionCard } satisfies Meta<typeof SectionCard>;

export const Default: StoryObj<typeof SectionCard> = {
  args: { icon: PackageIcon, tone: "info", title: "Items", children: "2× Herbal tea" },
};
