import type { Meta, StoryObj } from "@storybook/react-vite";

import { RiderLoader } from "./rider-loader";
import { SplashScreen } from "./splash-screen";

export default { title: "Components/SplashScreen" } satisfies Meta;

export const Open: StoryObj = { render: () => <SplashScreen name="9ja Doorstep" className="-m-6" /> };
export const Loading: StoryObj = { render: () => <RiderLoader className="mx-auto mt-24" /> };
