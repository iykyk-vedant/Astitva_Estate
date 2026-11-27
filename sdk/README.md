# Astitva Solana RWA SDK

Install the SDK in a TypeScript project:

```sh
npm install astitva-solana-rwa-sdk
```

The SDK provides a client for the Astitva Anchor program, PDA derivation, document commitment hashing, and distribution receipt Merkle proofs. Your application must connect to a deployed Astitva program and provide its Anchor IDL and an Anchor provider:

```ts
import { AnchorProvider, type Idl, type Wallet } from "@coral-xyz/anchor";
import { Connection } from "@solana/web3.js";
import { createRegistryClient } from "astitva-solana-rwa-sdk";

const connection = new Connection("https://api.devnet.solana.com", "confirmed");
const wallet: Wallet = yourAnchorCompatibleWallet; // Supply your wallet adapter.
const provider = new AnchorProvider(connection, wallet, { commitment: "confirmed" });
const idl = /* load the IDL generated for your deployed program */ {} as Idl;
const registry = createRegistryClient({ idl, provider });
```

The wallet above is only an illustrative placeholder: a generated keypair has no funds and is not a production wallet. Load the IDL and program address for the deployment you intend to use. The SDK does not deploy or host the program.

For pure receipt-proof helpers, import from `astitva-solana-rwa-sdk/distribution`. See the repository README and fictional demo for end-to-end examples.

This is an experimental prototype. Do not use it for real property, identity, tax, legal, or payment data. Hashes and attestations do not establish legal title, regulatory compliance, or payment settlement.
