import type { UserRole } from "@/features/auth/types";

export function getRoleHomePath(role: UserRole) {
  return role === "admin" ? "/admin" : "/aluno";
}
