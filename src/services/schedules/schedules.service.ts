import { supabase } from "@/services/supabase/client";

export async function generateWeeklySchedule(params?: {
  weekStart?: string;
  force?: boolean;
}) {
  const { data, error } = await supabase.rpc("generate_weekly_cleaning_schedule", {
    p_week_start: params?.weekStart,
    p_force: params?.force ?? false,
  });

  if (error) {
    throw error;
  }

  return data;
}
