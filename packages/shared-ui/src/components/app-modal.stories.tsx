import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "../ui/button";
import { AppModal, AppModalProvider } from "./app-modal";

export default { title: "Components/AppModal" } satisfies Meta;

export const Confirm: StoryObj = {
  render: () => (
    <AppModalProvider>
      <Button
        onClick={() =>
          AppModal.open({
            title: "Sign out?",
            description: "You'll need your password to get back in.",
            content: null,
            size: "small",
            secondaryButton: { children: "Stay" },
            primaryButton: { children: "Sign out", variant: "destructive" },
          })
        }
      >
        Open
      </Button>
    </AppModalProvider>
  ),
};
