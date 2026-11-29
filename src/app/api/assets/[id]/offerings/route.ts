import { NextResponse } from "next/server";
import { requireApiRole } from "../../../../../lib/auth/api";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole("issuer");
  if ("response" in auth) return auth.response;
  const { id: assetId } = await params;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter proposal details." }, { status: 400 }); }
  const title = cleanText(body.title, 3, 120);
  const summary = cleanText(body.summary, 10, 2000);
  const rightsSummary = cleanText(body.rightsSummary, 10, 2000);
  if (body.fictionalDemo !== true || !title || !summary || !rightsSummary) {
    return NextResponse.json({ error: "Complete all proposal fields and confirm this is illustrative information." }, { status: 400 });
  }
  const { data, error } = await auth.client.from("offering_proposals").insert({ asset_id: assetId, issuer_id: auth.user.id, title, summary, rights_summary: rightsSummary }).select("id,title,summary,rights_summary,created_at").single();
  if (error || !data) return NextResponse.json({ error: "A proposal requires an approved evidence submission." }, { status: 400 });
  return NextResponse.json({ proposal: data }, { status: 201 });
}

function cleanText(value: unknown, min: number, max: number) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length >= min && text.length <= max ? text : null;
}
