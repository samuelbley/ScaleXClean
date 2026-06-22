import { Outlet } from "react-router-dom";
import { Header } from "@/components/layout/Header";

export function AppLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main>
        <Outlet />
      </main>
    </div>
  );
}
