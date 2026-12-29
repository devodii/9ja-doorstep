import type { Meta, StoryObj } from "@storybook/react-vite";

import { IntroLayout } from "./intro-layout";

export default {
  title: "Components/IntroLayout",
  component: IntroLayout,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof IntroLayout>;

export const Default: StoryObj<typeof IntroLayout> = {
  args: { name: "9ja Doorstep", children: <h1 className="font-display text-4xl">Welcome back</h1> },
};
