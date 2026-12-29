import * as React from "react";

import type { Preview } from "@storybook/react-vite";

import { TooltipProvider } from "../src/ui/tooltip";
import "./preview.css";

const preview: Preview = {
  parameters: { layout: "fullscreen", backgrounds: { disable: true } },
  initialGlobals: { theme: "light" },
  globalTypes: {
    theme: {
      toolbar: { title: "Theme", icon: "circlehollow", items: ["light", "dark"], dynamicTitle: true },
    },
  },
  decorators: [
    (Story, { globals }) => {
      React.useEffect(() => {
        document.documentElement.classList.toggle("dark", globals.theme === "dark");
      }, [globals.theme]);

      return (
        <TooltipProvider>
          <div className="min-h-screen p-6 font-sans antialiased">
            <Story />
          </div>
        </TooltipProvider>
      );
    },
  ],
};

export default preview;
