"use server";
import { redirect } from "next/navigation";
import { serverSupabase } from "../../lib/auth/supabase";
import { isRole, roleHome } from "../../lib/auth/roles";

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) redirect("/login?error=credentials");
  let client;
  try { client = await serverSupabase(); } catch { redirect("/login?error=setup"); }
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) redirect("/login?error=credentials");
  const { data: grants, error: grantError } = await client.from("user_roles").select("role").eq("user_id", data.user.id);
  const granted = grants?.map((item) => item.role).filter(isRole) ?? [];
  if (grantError || granted.length === 0) { await client.auth.signOut(); redirect("/login?error=role"); }
  const requested = String(formData.get("next") ?? "");
  const match = /^\/dashboard\/(issuer|verifier|investor|admin)$/.exec(requested);
  if (match && (granted.includes(match[1] as typeof granted[number]) || granted.includes("admin"))) redirect(requested);
  redirect(roleHome[granted[0]]);
}

export async function signOut() {
  try { const client = await serverSupabase(); await client.auth.signOut(); } catch { /* Unconfigured auth has no session. */ }
  redirect("/");
}
