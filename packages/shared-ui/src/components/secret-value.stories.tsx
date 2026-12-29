import type { Meta, StoryObj } from "@storybook/react-vite";

import { SecretValue } from "./secret-value";

export default { title: "Components/SecretValue", component: SecretValue } satisfies Meta<typeof SecretValue>;

export const Default: StoryObj<typeof SecretValue> = {
  args: { label: "password", reveal: async () => "Harbour-4821", className: "w-72" },
};
