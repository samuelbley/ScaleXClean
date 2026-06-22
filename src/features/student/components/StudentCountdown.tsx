import { useEffect, useMemo, useState } from "react";

type StudentCountdownProps = {
  date: string;
};

function getDistance(date: string) {
  const target = new Date(`${date}T23:59:59`).getTime();
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);

  return { days, hours, minutes };
}

export function StudentCountdown({ date }: StudentCountdownProps) {
  const [now, setNow] = useState(Date.now());
  const distance = useMemo(() => {
    void now;
    return getDistance(date);
  }, [date, now]);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <div className="grid grid-cols-3 gap-2">
      <div className="rounded-lg border p-3 text-center">
        <p className="text-2xl font-semibold">{distance.days}</p>
        <p className="text-xs text-muted-foreground">dias</p>
      </div>
      <div className="rounded-lg border p-3 text-center">
        <p className="text-2xl font-semibold">{distance.hours}</p>
        <p className="text-xs text-muted-foreground">horas</p>
      </div>
      <div className="rounded-lg border p-3 text-center">
        <p className="text-2xl font-semibold">{distance.minutes}</p>
        <p className="text-xs text-muted-foreground">min</p>
      </div>
    </div>
  );
}
