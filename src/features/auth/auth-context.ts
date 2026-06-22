import { createContext } from "react";
import type { AuthProfile, AuthState } from "@/features/auth/types";

export type AuthContextValue = AuthState & {
  login: (credentials: { email: string; password: string }) => Promise<AuthProfile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<AuthProfile | null>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
