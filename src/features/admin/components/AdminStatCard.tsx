import { StatCard } from "@/components/shared/StatCard";

type AdminStatCardProps = {
  label: string;
  value: number;
  description?: string;
};

export function AdminStatCard({ description, label, value }: AdminStatCardProps) {
  return <StatCard description={description} label={label} value={value} />;
}
