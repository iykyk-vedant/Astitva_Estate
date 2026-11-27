import { redirect } from "next/navigation";
import { serverSupabase } from "./supabase";
import { isRole, type Role } from "./roles";

export async function requireRole(role: Role) {
  let client;
  try { client = await serverSupabase(); }
  catch { redirect("/login?error=setup"); }
  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError || !user) redirect(`/login?next=${encodeURIComponent(`/dashboard/${role}`)}`);
  const { data, error } = await client.from("user_roles").select("role").eq("user_id", user.id);
  if (error || !data || !data.some((row) => row.role === role || row.role === "admin")) redirect("/login?error=role");
  return { user, client, roles: data.map((row) => row.role).filter(isRole) };
}
