import type { Meta, StoryObj } from "@storybook/react-vite";

import { FindScene } from "./find-scene";

export default { title: "Components/FindScene", component: FindScene } satisfies Meta<typeof FindScene>;

export const Idle: StoryObj<typeof FindScene> = { args: { className: "w-96" } };
export const Searching: StoryObj<typeof FindScene> = { args: { state: "searching", className: "w-96" } };
export const Found: StoryObj<typeof FindScene> = { args: { state: "found", className: "w-96" } };
