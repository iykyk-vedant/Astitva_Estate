import { NextResponse } from "next/server";
import { BorshCoder, type Idl } from "@coral-xyz/anchor";
import { Connection, PublicKey } from "@solana/web3.js";
import idl from "../../../../protocol/indian_rwa_registry.json";

export const dynamic = "force-dynamic";
export async function GET() {
  const rpc = process.env.SOLANA_RPC_URL;
  const assetAddress = process.env.SOLANA_ASSET_ADDRESS;
  const offeringAddress = process.env.SOLANA_OFFERING_ADDRESS;
  const epochAddress = process.env.SOLANA_EPOCH_ADDRESS;
  if (!rpc || !assetAddress || !offeringAddress || !epochAddress) return NextResponse.json({ mode: "scenario", reason: "Live account addresses are not configured." });
  try {
    const connection = new Connection(rpc, "confirmed");
    const programId = new PublicKey(idl.address);
    const [assetKey, offeringKey, epochKey] = [assetAddress, offeringAddress, epochAddress].map((s) => new PublicKey(s));
    const [assetInfo, offeringInfo, epochInfo] = await Promise.all([assetKey, offeringKey, epochKey].map((key) => connection.getAccountInfo(key)));
    if (!assetInfo || !offeringInfo || !epochInfo) throw new Error("One or more registry accounts were not found on this RPC.");
    for (const info of [assetInfo, offeringInfo, epochInfo]) if (!info.owner.equals(programId)) throw new Error("Registry account owner does not match the bundled program ID.");
    const coder = new BorshCoder(idl as Idl);
    const asset = coder.accounts.decode("AssetRegistry", assetInfo.data) as Record<string, any>;
    const offering = coder.accounts.decode("Offering", offeringInfo.data) as Record<string, any>;
    const epoch = coder.accounts.decode("DistributionEpoch", epochInfo.data) as Record<string, any>;
    if (!offering.asset.equals(assetKey) || !epoch.asset.equals(assetKey) || !offering.issuer.equals(asset.issuer) || !epoch.issuer.equals(asset.issuer)) throw new Error("Cross-registry asset or issuer relationship failed.");
    const docs = await connection.getProgramAccounts(programId, { commitment: "confirmed", filters: [{ memcmp: { offset: 8, bytes: assetKey.toBase58() } }] });
    const documents = docs.flatMap(({ pubkey, account }) => {
      try { const value = coder.accounts.decode("DocumentVersion", account.data) as Record<string, any>; return [{ address: pubkey.toBase58(), version: value.version.toString(), type: Object.keys(value.documentType)[0], hash: Buffer.from(value.documentHash).toString("hex"), previous: value.previousVersion?.toBase58() ?? null }]; }
      catch { return []; }
    });
    return NextResponse.json({ mode: "live", network: rpc, programId: programId.toBase58(), asset: { address: assetAddress, issuer: asset.issuer.toBase58(), idHex: Buffer.from(asset.assetId).toString("hex") }, offering: { address: offeringAddress, registered: offering.registeredCount, invited: offering.invitedCount, applied: offering.appliedCount, allotted: offering.allottedCount, closed: offering.closed }, epoch: { address: epochAddress, id: epoch.epochId.toString(), root: Buffer.from(epoch.merkleRoot).toString("hex"), finalized: epoch.finalized, gross: epoch.gross.toString(), net: epoch.totalNet.toString() }, documents });
  } catch (error) { return NextResponse.json({ mode: "unavailable", reason: error instanceof Error ? error.message : "RPC read failed" }, { status: 503 }); }
}
