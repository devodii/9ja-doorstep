import { CheckCircleIcon, ClockIcon, MopedIcon, SealCheckIcon } from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Journey } from "./journey";

export default { title: "Components/Journey", component: Journey } satisfies Meta<typeof Journey>;

export const OnTheWay: StoryObj<typeof Journey> = {
  args: {
    current: 2,
    moving: true,
    tone: "violet",
    steps: [
      { label: "Pending", icon: ClockIcon },
      { label: "Booked", icon: SealCheckIcon },
      { label: "On the way", icon: MopedIcon },
      { label: "Delivered", icon: CheckCircleIcon },
    ],
  },
};
