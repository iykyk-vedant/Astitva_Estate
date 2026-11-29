import { NextResponse } from "next/server";
import { requireApiRoles } from "../../../../../../../lib/auth/api";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; documentId: string }> }) {
  const auth = await requireApiRoles(["issuer", "verifier"]);
  if ("response" in auth) return auth.response;
  const { id: assetId, documentId } = await params;
  const { data: document, error } = await auth.client.from("asset_documents").select("storage_path").eq("id", documentId).eq("asset_id", assetId).maybeSingle();
  if (error || !document) return NextResponse.json({ error: "Evidence file not found or access is not allowed." }, { status: 404 });
  const { data, error: signedUrlError } = await auth.client.storage.from("asset-evidence").createSignedUrl(document.storage_path, 60);
  if (signedUrlError || !data?.signedUrl) return NextResponse.json({ error: "Could not create a short-lived file link." }, { status: 403 });
  return NextResponse.json({ url: data.signedUrl });
}
