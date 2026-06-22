import { ErrorState } from "@/components/shared/ErrorState";

type AdminErrorStateProps = {
  message?: string;
};

export function AdminErrorState({ message }: AdminErrorStateProps) {
  return <ErrorState message={message} />;
}
