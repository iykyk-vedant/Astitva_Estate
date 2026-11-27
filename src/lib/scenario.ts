import { buildDistributionTree, getDistributionProof, verifyDistributionProof, type DistributionReceipt } from "../../sdk/src/distribution";

const bytes = (value: number) => new Uint8Array(32).fill(value);
export const toHex = (value: Uint8Array) => Buffer.from(value).toString("hex");
export const asset = { id: "BKC-DEMO-001", name: "Astitva Meridian", place: "Bandra Kurla Complex, Mumbai", issuer: "Harborline Demo SPV", area: "42,000 sq ft", type: "Commercial office", status: "Fictional scenario" };
export const documents = [
  { id: "VAL-02", label: "Valuation report", version: 2, date: "28 Nov 2026", hash: "9d2a…71c8", status: "Latest issuer commitment", detail: "Area assumption revised; independent review must be assessed separately." },
  { id: "VAL-01", label: "Valuation report", version: 1, date: "21 Nov 2026", hash: "20bf…a10e", status: "Superseded by v2", detail: "Earlier valuation remains in the history." },
  { id: "TITLE-01", label: "Title-search report", version: 1, date: "20 Nov 2026", hash: "c622…03fa", status: "Issuer commitment", detail: "Hash does not establish title or source authenticity." },
  { id: "LEASE-01", label: "Lease statement", version: 1, date: "22 Nov 2026", hash: "ad39…b61f", status: "Issuer commitment", detail: "Fictional lease evidence; no real rent was received." },
];
export const offering = { id: "OFFER-DEMO-01", registered: 8, invited: 6, applied: 4, allotted: 3, cap: 12, status: "Open in scenario" };
export const receipts: DistributionReceipt[] = [
  { investorRef: bytes(31), gross: 125000n, withheld: 12500n, net: 112500n, nonce: 1n },
  { investorRef: bytes(32), gross: 98000n, withheld: 9800n, net: 88200n, nonce: 2n },
  { investorRef: bytes(33), gross: 142000n, withheld: 14200n, net: 127800n, nonce: 3n },
].map((receipt) => ({ ...receipt, programId: bytes(7), asset: bytes(11), epochId: 202611n, currencyCode: "INR", decimals: 2 }));
export const tree = buildDistributionTree(receipts);
export const proof = getDistributionProof(tree, 1);
export const demoProofValid = verifyDistributionProof(receipts[1], proof, tree.root);
export const money = (amount: bigint) => `₹${(Number(amount) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
