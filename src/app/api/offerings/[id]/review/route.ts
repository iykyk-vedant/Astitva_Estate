import { NextResponse } from "next/server";
import { requireApiRole } from "../../../../../lib/auth/api";

const decisions = new Set(["approved", "changes_requested", "rejected"]);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole("verifier");
  if ("response" in auth) return auth.response;
  const { id: proposalId } = await params;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter a proposal review." }, { status: 400 }); }
  const decision = typeof body.decision === "string" && decisions.has(body.decision) ? body.decision : null;
  const rationale = typeof body.rationale === "string" ? body.rationale.trim() : "";
  if (!decision || rationale.length < 10 || rationale.length > 2000) return NextResponse.json({ error: "Select a decision and provide a 10–2,000 character rationale." }, { status: 400 });
  const { data: proposal, error: proposalError } = await auth.client.from("offering_proposals").select("id,asset_id,issuer_id").eq("id", proposalId).maybeSingle();
  if (proposalError || !proposal) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  if (proposal.issuer_id === auth.user.id) return NextResponse.json({ error: "Issuers cannot review their own proposal." }, { status: 403 });
  const { data, error } = await auth.client.from("offering_reviews").insert({ asset_id: proposal.asset_id, proposal_id: proposalId, reviewer_id: auth.user.id, decision, rationale }).select("id,decision,rationale,created_at").single();
  if (error || !data) return NextResponse.json({ error: "Could not append the proposal review." }, { status: 400 });
  return NextResponse.json({ review: data }, { status: 201 });
}
