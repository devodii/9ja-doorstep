import type { Meta, StoryObj } from "@storybook/react-vite";

import { MopedIcon, PlusIcon } from "@phosphor-icons/react";

import { Button } from "../ui/button";
import { EmptyState } from "./empty-state";

export default { title: "Components/EmptyState" } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <EmptyState
      icon={MopedIcon}
      tone="success"
      title="No deliveries yet"
      description="Orders assigned to you show up here."
    >
      <Button>
        <PlusIcon />
        New order
      </Button>
    </EmptyState>
  ),
};
