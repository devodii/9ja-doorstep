import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  ChatCircleTextIcon,
  CheckCircleIcon,
  MopedIcon,
  PackageIcon,
  PhoneCallIcon,
  UserCheckIcon,
} from "@phosphor-icons/react";

import { Chip } from "./chip";
import { PageHeader } from "./page-header";
import { RiderScene } from "./rider-scene";
import { Timeline, TimelineItem } from "./timeline";

export default { title: "Components/Timeline" } satisfies Meta;

export const OrderHistory: StoryObj = {
  render: () => (
    <div className="max-w-xl space-y-6">
      <PageHeader title="PH-000123" description="Ada Okafor · Rumuokoro">
        <Chip tone="success" icon={CheckCircleIcon}>
          Delivered
        </Chip>
      </PageHeader>
      <Timeline>
        <TimelineItem icon={PackageIcon} title="Order created" meta="Moadop · 09:02" />
        <TimelineItem icon={PhoneCallIcon} tone="info" title="Daniel called the recipient" meta="09:14" />
        <TimelineItem icon={ChatCircleTextIcon} tone="warning" title="Comment" meta="Internal · 09:16">
          Customer wants it after 2pm, she is still at work.
        </TimelineItem>
        <TimelineItem icon={UserCheckIcon} tone="info" title="Assigned to Emeka" meta="09:20" />
        <TimelineItem icon={MopedIcon} tone="violet" title="Out for delivery" meta="13:40">
          <RiderScene aria-label="Rider on the way" className="max-w-64 rounded-xl border bg-card px-2 pt-2" />
        </TimelineItem>
        <TimelineItem icon={CheckCircleIcon} tone="success" title="Delivered" meta="14:05">
          Collected ₦12,500 by transfer
        </TimelineItem>
      </Timeline>
    </div>
  ),
};
