import type { Meta, StoryObj } from "@storybook/react-vite";

import { RiderScene } from "./rider-scene";
import { SplashScreen } from "./splash-screen";

export default { title: "Components/SplashScreen" } satisfies Meta;

export const Open: StoryObj = { render: () => <SplashScreen name="9ja Doorstep" className="-m-6" /> };
export const Loading: StoryObj = { render: () => <RiderScene className="mx-auto mt-24 max-w-52" /> };
