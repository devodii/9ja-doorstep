import { EmptyState, PageHeader } from "@9ja-doorstep/shared-ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Today" />
      <EmptyState title="Nothing here yet" description="Your deliveries for today will show here." />
    </>
  );
}
