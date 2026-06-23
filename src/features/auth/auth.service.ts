import { supabase } from "@/services/supabase/client";
import type { AuthProfile } from "@/features/auth/types";

type ProfileRow = {
  id: string;
  auth_user_id: string;
  student_id: string | null;
  role: "admin" | "student";
  full_name: string;
};

function mapProfile(row: ProfileRow): AuthProfile {
  return {
    id: row.id,
    authUserId: row.auth_user_id,
    studentId: row.student_id,
    role: row.role,
    fullName: row.full_name,
  };
}

export async function getCurrentUserProfile() {
  const { data, error } = await supabase.rpc("get_current_user_profile");

  if (error) {
    throw error;
  }

  const profile = data?.[0] as ProfileRow | undefined;

  return profile ? mapProfile(profile) : null;
}

export async function signInWithEmailAndPassword(credentials: {
  email: string;
  password: string;
}) {
  const { data, error } = await supabase.auth.signInWithPassword(credentials);

  if (error) {
    throw error;
  }

  return data;
}

export async function signUpWithEmailAndPassword(input: {
  fullName: string;
  email: string;
  password: string;
}) {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
      },
    },
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}
