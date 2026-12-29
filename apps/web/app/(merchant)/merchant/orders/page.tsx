import { EmptyState, PageHeader } from "@9ja-doorstep/shared-ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Orders" />
      <EmptyState title="Nothing here yet" description="Your orders will show here." />
    </>
  );
}
