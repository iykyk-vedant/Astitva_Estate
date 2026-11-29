import { NextResponse } from "next/server";
import { requireApiRole } from "../../../../../lib/auth/api";

const decisions = new Set(["approved", "changes_requested", "rejected"]);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole("verifier");
  if ("response" in auth) return auth.response;
  const { id: assetId } = await params;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter a review decision and rationale." }, { status: 400 }); }
  const submissionId = typeof body.submissionId === "string" ? body.submissionId : "";
  const decision = typeof body.decision === "string" && decisions.has(body.decision) ? body.decision : null;
  const rationale = typeof body.rationale === "string" ? body.rationale.trim() : "";
  if (!isUuid(submissionId) || !decision || rationale.length < 10 || rationale.length > 2000) return NextResponse.json({ error: "Select a decision and provide a 10–2,000 character rationale." }, { status: 400 });

  const { data: asset, error: assetError } = await auth.client.from("demo_assets").select("issuer_id").eq("id", assetId).maybeSingle();
  if (assetError || !asset || asset.issuer_id === auth.user.id) return NextResponse.json({ error: "A verifier cannot review their own asset." }, { status: 403 });
  const { data: submission } = await auth.client.from("asset_submissions").select("id").eq("id", submissionId).eq("asset_id", assetId).maybeSingle();
  if (!submission) return NextResponse.json({ error: "Submission not found." }, { status: 404 });

  const { data, error } = await auth.client.from("asset_reviews").insert({ asset_id: assetId, submission_id: submissionId, reviewer_id: auth.user.id, decision, rationale }).select("id,decision,rationale,created_at").single();
  if (error || !data) return NextResponse.json({ error: "Could not append the review decision." }, { status: 400 });
  return NextResponse.json({ review: data }, { status: 201 });
}

function isUuid(value: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
