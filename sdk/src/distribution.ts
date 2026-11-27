import { sha256 } from "@noble/hashes/sha256";

const LEAF_DOMAIN = new TextEncoder().encode("indian-rwa:distribution-receipt:v2\0");
const LEAF_PREFIX = Uint8Array.of(0);
const NODE_PREFIX = Uint8Array.of(1);
const SET_PREFIX = Uint8Array.of(2);

export type DistributionReceipt = {
  programId: Uint8Array;
  asset: Uint8Array;
  epochId: bigint;
  investorRef: Uint8Array;
  gross: bigint;
  withheld: bigint;
  net: bigint;
  currencyCode: string;
  decimals: number;
  nonce: bigint;
};

export type DistributionProof = { leafIndex: number; leafCount: number; siblings: Uint8Array[] };
export type DistributionTree = { leaves: Uint8Array[]; root: Uint8Array };

export function canonicalReceiptBytes(receipt: DistributionReceipt): Uint8Array {
  assertBytes(receipt.programId, 32, "programId");
  assertBytes(receipt.asset, 32, "asset");
  assertBytes(receipt.investorRef, 32, "investorRef");
  assertU64(receipt.epochId, "epochId");
  assertU64(receipt.gross, "gross");
  assertU64(receipt.withheld, "withheld");
  assertU64(receipt.net, "net");
  assertU64(receipt.nonce, "nonce");
  if (receipt.net !== receipt.gross - receipt.withheld || receipt.withheld > receipt.gross) {
    throw new Error("receipt net must equal gross minus withheld");
  }
  if (!/^[A-Z]{3}$/.test(receipt.currencyCode)) throw new Error("currencyCode must be three uppercase letters");
  if (!Number.isInteger(receipt.decimals) || receipt.decimals < 0 || receipt.decimals > 255) {
    throw new Error("decimals must fit in u8");
  }
  const code = new TextEncoder().encode(receipt.currencyCode);
  return concat(
    LEAF_DOMAIN, receipt.programId, receipt.asset, u64le(receipt.epochId), receipt.investorRef,
    u64le(receipt.gross), u64le(receipt.withheld), u64le(receipt.net), code,
    Uint8Array.of(receipt.decimals), u64le(receipt.nonce),
  );
}

export function hashReceiptLeaf(receipt: DistributionReceipt): Uint8Array {
  const bytes = canonicalReceiptBytes(receipt);
  return sha256(concat(LEAF_PREFIX, bytes));
}

export function buildDistributionTree(receipts: DistributionReceipt[]): DistributionTree {
  if (receipts.length === 0) throw new Error("at least one receipt is required");
  const leaves = receipts.map(hashReceiptLeaf);
  const unique = new Set(leaves.map((leaf) => Array.from(leaf).join(",")));
  if (unique.size !== leaves.length) throw new Error("duplicate receipt commitment in distribution tree");
  return { leaves, root: hashSetRoot(leaves.length, treeHash(leaves)) };
}

export function getDistributionProof(tree: DistributionTree, leafIndex: number): DistributionProof {
  if (!Number.isInteger(leafIndex) || leafIndex < 0 || leafIndex >= tree.leaves.length) {
    throw new Error("leafIndex is out of range");
  }
  return { leafIndex, leafCount: tree.leaves.length, siblings: collectProof(tree.leaves, leafIndex) };
}

export function verifyDistributionProof(
  receipt: DistributionReceipt,
  proof: DistributionProof,
  expectedRoot: Uint8Array,
): boolean {
  if (expectedRoot.length !== 32 || !Number.isSafeInteger(proof.leafCount) || proof.leafCount < 1 ||
      !Number.isSafeInteger(proof.leafIndex) || proof.leafIndex < 0 || proof.leafIndex >= proof.leafCount ||
      proof.siblings.some((node) => node.length !== 32)) return false;
  try {
    let siblingIndex = 0;
    const hashAt = (index: number, count: number): Uint8Array => {
      if (count === 1) return hashReceiptLeaf(receipt);
      const split = largestPowerOfTwoLessThan(count);
      if (index < split) {
        const left = hashAt(index, split);
        const right = proof.siblings[siblingIndex++];
        if (!right) throw new Error("proof is incomplete");
        return hashNode(left, right);
      }
      const right = hashAt(index - split, count - split);
      const left = proof.siblings[siblingIndex++];
      if (!left) throw new Error("proof is incomplete");
      return hashNode(left, right);
    };
    const hash = hashAt(proof.leafIndex, proof.leafCount);
    if (siblingIndex !== proof.siblings.length) return false;
    return equalBytes(hashSetRoot(proof.leafCount, hash), expectedRoot);
  } catch {
    return false;
  }
}

function hashNode(left: Uint8Array, right: Uint8Array): Uint8Array {
  return sha256(concat(NODE_PREFIX, left, right));
}

function largestPowerOfTwoLessThan(value: number): number {
  let power = 1;
  while (power * 2 < value) power *= 2;
  return power;
}

function treeHash(leaves: Uint8Array[]): Uint8Array {
  if (leaves.length === 1) return leaves[0];
  const split = largestPowerOfTwoLessThan(leaves.length);
  return hashNode(treeHash(leaves.slice(0, split)), treeHash(leaves.slice(split)));
}

function hashSetRoot(leafCount: number, treeRoot: Uint8Array): Uint8Array {
  return sha256(concat(SET_PREFIX, u64le(BigInt(leafCount)), treeRoot));
}

function collectProof(leaves: Uint8Array[], index: number): Uint8Array[] {
  if (leaves.length === 1) return [];
  const split = largestPowerOfTwoLessThan(leaves.length);
  if (index < split) return [...collectProof(leaves.slice(0, split), index), treeHash(leaves.slice(split))];
  return [...collectProof(leaves.slice(split), index - split), treeHash(leaves.slice(0, split))];
}

function u64le(value: bigint): Uint8Array {
  const bytes = new Uint8Array(8);
  let remaining = value;
  for (let i = 0; i < 8; i += 1) {
    bytes[i] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }
  return bytes;
}

function assertU64(value: bigint, label: string): void {
  if (value < 0n || value > 0xffff_ffff_ffff_ffffn) throw new Error(`${label} must fit in u64`);
}

function assertBytes(value: Uint8Array, length: number, label: string): void {
  if (!(value instanceof Uint8Array) || value.length !== length) throw new Error(`${label} must be ${length} bytes`);
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.length; }
  return result;
}

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}
