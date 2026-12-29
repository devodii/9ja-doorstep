import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  CheckCircleIcon,
  ClockIcon,
  LightningIcon,
  MopedIcon,
  PhoneSlashIcon,
  ProhibitIcon,
} from "@phosphor-icons/react";

import { TONES, type Tone } from "../lib/tones";
import { Chip } from "./chip";
import { IconBadge } from "./icon-badge";

export default { title: "Components/Chip" } satisfies Meta;

const SAMPLES = [
  { tone: "warning", icon: ClockIcon, label: "Pending" },
  { tone: "info", icon: CheckCircleIcon, label: "Booked" },
  { tone: "violet", icon: MopedIcon, label: "In transit" },
  { tone: "success", icon: CheckCircleIcon, label: "Delivered" },
  { tone: "danger", icon: PhoneSlashIcon, label: "Failed · Not picking calls" },
  { tone: "neutral", icon: ProhibitIcon, label: "Cancelled" },
] as const;

export const Tones: StoryObj = {
  render: () => (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {SAMPLES.map(({ label, ...props }) => (
          <Chip key={label} {...props}>
            {label}
          </Chip>
        ))}
        <Chip tone="danger" icon={LightningIcon}>
          Urgent
        </Chip>
        <Chip onRemove={() => {}}>Removable</Chip>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {(Object.keys(TONES) as Tone[]).map((tone) => (
          <IconBadge key={tone} tone={tone} icon={MopedIcon} />
        ))}
        <IconBadge icon={MopedIcon} tone="success" size="lg" />
      </div>
    </div>
  ),
};
