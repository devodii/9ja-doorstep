import { EmptyState, PageHeader } from "@9ja-doorstep/shared-ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Board" />
      <EmptyState title="Nothing here yet" description="Orders from every merchant will line up here." />
    </>
  );
}
