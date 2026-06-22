import { StatCard } from "@/components/shared/StatCard";

type StudentStatCardProps = {
  label: string;
  value: number;
};

export function StudentStatCard({ label, value }: StudentStatCardProps) {
  return <StatCard label={label} value={value} />;
}
