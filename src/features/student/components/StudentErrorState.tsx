import { ErrorState } from "@/components/shared/ErrorState";

type StudentErrorStateProps = {
  message?: string;
};

export function StudentErrorState({ message }: StudentErrorStateProps) {
  return <ErrorState message={message} />;
}
