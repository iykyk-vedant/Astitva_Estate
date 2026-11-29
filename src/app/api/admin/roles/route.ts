import { NextResponse } from "next/server";
import { requireApiRole } from "../../../../lib/auth/api";
import { serverAdminSupabase } from "../../../../lib/auth/admin-client";
import { isRole } from "../../../../lib/auth/roles";

export async function GET() {
  const auth = await requireApiRole("admin");
  if ("response" in auth) return auth.response;
  try {
    const admin = serverAdminSupabase();
    const [usersResult, rolesResult] = await Promise.all([
      admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      admin.from("user_roles").select("user_id,role"),
    ]);
    if (usersResult.error || rolesResult.error) throw new Error("Could not load account roles.");
    const rolesByUser = new Map<string, string[]>();
    for (const grant of rolesResult.data ?? []) rolesByUser.set(grant.user_id, [...(rolesByUser.get(grant.user_id) ?? []), grant.role]);
    const users = (usersResult.data?.users ?? []).map((user) => ({ id: user.id, email: user.email ?? "", roles: rolesByUser.get(user.id) ?? [] }));
    return NextResponse.json({ users });
  } catch {
    return NextResponse.json({ error: "Admin role tools are not configured on this deployment." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiRole("admin");
  if ("response" in auth) return auth.response;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter a user email and role action." }, { status: 400 }); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = typeof body.role === "string" && isRole(body.role) ? body.role : null;
  const action = body.action === "grant" || body.action === "revoke" ? body.action : null;
  if (!email || email.length > 254 || !role || !action) return NextResponse.json({ error: "Choose a registered account, role, and grant/revoke action." }, { status: 400 });

  try {
    const admin = serverAdminSupabase();
    let target = null;
    for (let page = 1; page <= 20 && !target; page++) {
      const result = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (result.error) throw new Error("Could not look up the account.");
      target = result.data.users.find((user) => user.email?.toLowerCase() === email) ?? null;
      if (result.data.users.length < 1000) break;
    }
    if (!target) return NextResponse.json({ error: "No Supabase Auth account uses that email." }, { status: 404 });
    if (action === "revoke" && target.id === auth.user.id && role === "admin") return NextResponse.json({ error: "You cannot revoke your own admin access." }, { status: 400 });

    if (action === "grant") {
      const { error } = await admin.from("user_roles").upsert({ user_id: target.id, role }, { onConflict: "user_id,role", ignoreDuplicates: true });
      if (error) throw new Error("Could not grant the role.");
    } else {
      const { error } = await admin.from("user_roles").delete().eq("user_id", target.id).eq("role", role);
      if (error) throw new Error("Could not revoke the role.");
    }
    await admin.from("workflow_audit_events").insert({ actor_id: auth.user.id, actor_role: "admin", event_type: action === "grant" ? "ROLE_GRANTED" : "ROLE_REVOKED", target_id: target.id, details: { role } });
    return NextResponse.json({ success: true, email, role, action });
  } catch {
    return NextResponse.json({ error: "Role update failed. Check server-side Supabase admin configuration." }, { status: 503 });
  }
}
