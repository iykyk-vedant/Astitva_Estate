import { redirect } from "next/navigation";
import { serverSupabase } from "../../lib/auth/supabase";
import { isRole, roleHome } from "../../lib/auth/roles";
export default async function Dashboard() {
  let client;
  try { client = await serverSupabase(); } catch { redirect("/login?error=setup"); }
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await client.from("user_roles").select("role").eq("user_id", user.id);
  const role = data?.map((row) => row.role).find(isRole);
  if (!role) redirect("/login?error=role");
  redirect(roleHome[role]);
}
