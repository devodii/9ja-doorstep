import type { Meta, StoryObj } from "@storybook/react-vite";

import { RiderScene } from "./rider-scene";

export default { title: "Components/RiderScene" } satisfies Meta;

export const Variants: StoryObj = {
  render: () => (
    <div className="flex flex-wrap items-end gap-8">
      <RiderScene className="max-w-sm" />
      <RiderScene still className="max-w-sm" />
      <RiderScene mark className="size-24" />
      <RiderScene mark still className="size-24" />
    </div>
  ),
};
