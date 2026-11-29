import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiRole } from "../../../../../lib/auth/api";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole("issuer");
  if ("response" in auth) return auth.response;
  const { id: assetId } = await params;
  const { data: documents, error } = await auth.client.from("asset_documents").select("id,document_type,version,sha256").eq("asset_id", assetId).order("document_type").order("version");
  if (error || !documents?.length) return NextResponse.json({ error: "Upload at least one synthetic evidence file before submitting." }, { status: 400 });
  const requiredTypes = ["property_card", "sale_deed", "index_ii", "encumbrance_certificate", "approved_plans", "occupancy_certificate", "property_tax_receipt", "valuation_report"];
  const uploadedTypes = new Set(documents.map((document) => document.document_type));
  const missingTypes = requiredTypes.filter((type) => !uploadedTypes.has(type));
  if (missingTypes.length) return NextResponse.json({ error: `Upload all eight required checklist categories before submitting. Missing: ${missingTypes.map((type) => type.replaceAll("_", " ")).join(", ")}.` }, { status: 400 });
  const canonical = JSON.stringify(documents.map((doc) => ({ id: doc.id, type: doc.document_type, version: doc.version, sha256: doc.sha256 })));
  const manifestSha256 = createHash("sha256").update(canonical).digest("hex");
  const { data, error: insertError } = await auth.client.from("asset_submissions").insert({
    asset_id: assetId,
    issuer_id: auth.user.id,
    document_ids: documents.map((doc) => doc.id),
    manifest_sha256: manifestSha256,
  }).select("id,asset_id,manifest_sha256,submitted_at").single();
  if (insertError || !data) return NextResponse.json({ error: "Could not submit this version for independent review." }, { status: 400 });
  return NextResponse.json({ submission: data }, { status: 201 });
}
