import { EmptyState } from "@/components/shared/EmptyState";

type AdminEmptyStateProps = {
  title: string;
};

export function AdminEmptyState({ title }: AdminEmptyStateProps) {
  return <EmptyState title={title} />;
}
