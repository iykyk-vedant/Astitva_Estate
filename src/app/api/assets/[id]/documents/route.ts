import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "../../../../../lib/auth/api";

const allowedTypes = new Set(["property_card", "sale_deed", "index_ii", "encumbrance_certificate", "approved_plans", "occupancy_certificate", "property_tax_receipt", "valuation_report", "lease_agreement", "valuation", "lease", "title_search", "distribution", "other"]);
const mimeExtensions: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole("issuer");
  if ("response" in auth) return auth.response;
  const { id: assetId } = await params;
  if (!isUuid(assetId)) return NextResponse.json({ error: "Invalid property reference." }, { status: 400 });

  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Choose a file and document type." }, { status: 400 }); }
  const file = form.get("file");
  const documentType = form.get("documentType");
  if (form.get("fictionalDemo") !== "on" || !(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024 || !mimeExtensions[file.type] || typeof documentType !== "string" || !allowedTypes.has(documentType)) {
    return NextResponse.json({ error: "Upload a PDF, PNG, JPEG, or WebP file up to 10 MB and select a document type." }, { status: 400 });
  }

  const { data: previous, error: previousError } = await auth.client.from("asset_documents").select("id,version").eq("asset_id", assetId).eq("document_type", documentType).order("version", { ascending: false }).limit(1).maybeSingle();
  if (previousError) return NextResponse.json({ error: "Could not read the existing document history." }, { status: 400 });

  const docId = randomUUID();
  const extension = mimeExtensions[file.type];
  const storagePath = `${auth.user.id}/${assetId}/${docId}.${extension}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const { error: uploadError } = await auth.client.storage.from("asset-evidence").upload(storagePath, bytes, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ error: "The evidence file could not be stored. Check the storage migration and try again." }, { status: 400 });

  const safeName = file.name.replace(/[^\p{L}\p{N} ._-]/gu, "_").slice(0, 180) || `evidence.${extension}`;
  const { data, error } = await auth.client.from("asset_documents").insert({
    id: docId,
    asset_id: assetId,
    uploader_id: auth.user.id,
    document_type: documentType,
    version: (previous?.version ?? 0) + 1,
    file_name: safeName,
    mime_type: file.type,
    size_bytes: file.size,
    sha256,
    storage_path: storagePath,
    supersedes_id: previous?.id ?? null,
  }).select("id,asset_id,document_type,version,file_name,mime_type,size_bytes,sha256,created_at").single();

  if (error || !data) {
    await auth.client.storage.from("asset-evidence").remove([storagePath]);
    return NextResponse.json({ error: "The evidence file was uploaded but could not be added to its version history." }, { status: 400 });
  }
  return NextResponse.json({ document: data }, { status: 201 });
}

function isUuid(value: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
