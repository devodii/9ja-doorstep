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
import { Timeline, TimelineDay, TimelineItem } from "./timeline";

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
        <TimelineDay data-day>Yesterday</TimelineDay>
        <TimelineItem icon={PackageIcon} title="Order created" actor="Moadop" time="4:02 PM" />
        <TimelineDay data-day>Today</TimelineDay>
        <TimelineItem icon={PhoneCallIcon} tone="info" title="Called the recipient" actor="Daniel" time="9:14 AM" />
        <TimelineItem icon={ChatCircleTextIcon} title="Team comment" actor="Daniel" time="9:16 AM">
          Customer wants it after 2pm, she is still at work.
        </TimelineItem>
        <TimelineItem icon={UserCheckIcon} tone="info" title="Assigned to Emeka" actor="Daniel" time="9:20 AM" />
        <TimelineItem current icon={MopedIcon} tone="violet" title="On the way" actor="Emeka" time="1:40 PM">
          <RiderScene aria-label="Rider on the way" className="max-w-64" />
        </TimelineItem>
      </Timeline>
    </div>
  ),
};
