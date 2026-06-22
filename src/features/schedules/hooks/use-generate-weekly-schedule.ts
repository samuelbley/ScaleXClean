import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "@/features/admin";
import { generateWeeklySchedule } from "@/services/schedules/schedules.service";

export function useGenerateWeeklySchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateWeeklySchedule,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["schedules"] });
      void queryClient.invalidateQueries({ queryKey: adminQueryKeys.schedule });
      void queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard });
    },
  });
}
