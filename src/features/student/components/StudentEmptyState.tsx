import { EmptyState } from "@/components/shared/EmptyState";

type StudentEmptyStateProps = {
  title: string;
};

export function StudentEmptyState({ title }: StudentEmptyStateProps) {
  return <EmptyState title={title} />;
}
