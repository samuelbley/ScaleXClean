import { LogoutButton } from "@/components/auth/LogoutButton";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth";
import { APP_NAME } from "@/lib/constants";

export function Header() {
  const { role } = useAuth();

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <strong className="text-base font-semibold">{APP_NAME}</strong>
          <LogoutButton />
        </div>
        {role === "admin" ? (
          <nav className="flex gap-2 overflow-x-auto text-sm text-muted-foreground">
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/admin">
              Dashboard
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/admin/escalas">
              Escalas
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/admin/limpezas">
              Limpezas
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/admin/justificativas">
              Justificativas
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/admin/alunos">
              Alunos
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/admin/advertencias">
              Advertências
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/admin/faltas">
              Faltas
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/admin/voluntariados">
              Voluntariados
            </Link>
          </nav>
        ) : null}
        {role === "student" ? (
          <nav className="flex gap-2 overflow-x-auto text-sm text-muted-foreground">
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/aluno">
              Dashboard
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/aluno/escala">
              Minha escala
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/aluno/enviar">
              Enviar limpeza
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/aluno/historico">
              Histórico
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/aluno/faltas">
              Faltas
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/aluno/advertencias">
              Advertências
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/aluno/voluntariados">
              Voluntariados
            </Link>
            <Link className="rounded-md px-3 py-2 hover:bg-accent" to="/aluno/justificativas">
              Justificativas
            </Link>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
