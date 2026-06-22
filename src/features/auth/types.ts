import type { Session, User } from "@supabase/supabase-js";

export type UserRole = "admin" | "student";

export type AuthProfile = {
  id: string;
  authUserId: string;
  studentId: string | null;
  role: UserRole;
  fullName: string;
};

export type AuthState = {
  isLoading: boolean;
  session: Session | null;
  user: User | null;
  profile: AuthProfile | null;
  role: UserRole | null;
};
