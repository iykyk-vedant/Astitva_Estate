import { NextResponse } from "next/server";
import { requireApiRole } from "../../../../../lib/auth/api";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole("investor");
  if ("response" in auth) return auth.response;
  const { id: proposalId } = await params;
  const { data: proposal, error: proposalError } = await auth.client.from("offering_proposals").select("id,asset_id").eq("id", proposalId).maybeSingle();
  if (proposalError || !proposal) return NextResponse.json({ error: "Approved demo proposal not found." }, { status: 404 });

  const { data: prior } = await auth.client.from("demo_interest_requests").select("id").eq("investor_id", auth.user.id).eq("proposal_id", proposalId).maybeSingle();
  if (prior) return NextResponse.json({ alreadyRegistered: true });
  const { error } = await auth.client.from("demo_interest_requests").insert({ investor_id: auth.user.id, asset_id: proposal.asset_id, proposal_id: proposalId });
  if (error?.code === "23505") return NextResponse.json({ alreadyRegistered: true });
  if (error) return NextResponse.json({ error: "Could not record demo interest." }, { status: 400 });
  return NextResponse.json({ alreadyRegistered: false }, { status: 201 });
}
