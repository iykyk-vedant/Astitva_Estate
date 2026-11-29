import { NextResponse } from "next/server";
import { serverSupabase } from "./supabase";
import type { Role } from "./roles";

export async function requireApiRoles(roles: readonly Role[]) {
  let client;
  try {
    client = await serverSupabase();
  } catch {
    return { response: NextResponse.json({ error: "Authentication is not configured." }, { status: 503 }) } as const;
  }

  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError || !user) {
    return { response: NextResponse.json({ error: "Sign in to continue." }, { status: 401 }) } as const;
  }

  const { data: grants, error: roleError } = await client.from("user_roles").select("role").eq("user_id", user.id);
  if (roleError || !grants?.some((grant) => roles.includes(grant.role as Role))) {
    return { response: NextResponse.json({ error: "This action requires the assigned workspace role." }, { status: 403 }) } as const;
  }

  return { user, client } as const;
}

export async function requireApiRole(role: Role) {
  return requireApiRoles([role]);
}
