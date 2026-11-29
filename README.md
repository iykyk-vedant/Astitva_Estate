# Astitva Estate

Astitva Estate is a role-based web application for following a fictional commercial property through evidence submission, independent review, placement records, and receipt-proof checks. It connects to the [Astitva Solana Registry Protocol](https://github.com/iykyk-vedant/Astitva-Solana_RWA_Protocal).

> **Scope:** This is an experimental recordkeeping application. It does not prove legal title, document authenticity, regulatory compliance, tax treatment, investor eligibility, rent receipt, or payment settlement. Use fictional details and synthetic files only.

[Open the hosted application](https://astitva-estate.vercel.app) · [Protocol source](https://github.com/iykyk-vedant/Astitva-Solana_RWA_Protocal) · [Protocol architecture flow](https://github.com/iykyk-vedant/Astitva-Solana_RWA_Protocal/blob/main/docs/architecture-flow.gif)

## How the application works

The app keeps workspace access, private files, review decisions, and legal or accounting judgments off-chain. The issuer and verifier use a connected Solana devnet wallet to write asset, document, offering, and attestation commitments to the registry program.

```mermaid
flowchart LR
  subgraph People[Role workspaces]
    I[Issuer]
    V[Verifier]
    N[Investor]
    A[Administrator]
  end

  UI[Astitva Estate\nNext.js application]
  S[Supabase Auth + Postgres\nroles, property details, reviews]
  B[Private evidence bucket\noriginal files]
  SDK[TypeScript registry SDK]
  W[User wallet\nsigns transactions]
  C[Solana devnet\none Anchor program]
  R[Optional read-only RPC explorer]

  I --> UI
  V --> UI
  N --> UI
  A --> UI
  UI <--> S
  UI <--> B
  UI --> SDK
  W --> SDK
  SDK --> C
  UI --> R
  R --> C
```

The signed wallet transaction and Supabase review entry serve different purposes. The chain records scoped commitments and attestations; Supabase stores workspace state, private file references, and detailed review rationale.

### Property and evidence review flow

```mermaid
sequenceDiagram
  actor Issuer
  participant App as Astitva Estate
  participant Store as Supabase
  participant Chain as Solana registry
  actor Verifier

  Issuer->>App: Create fictional property
  App->>Store: Save property details
  App->>Chain: Create shared asset record
  Issuer->>App: Upload eight required evidence categories
  App->>Store: Store original files privately
  App->>Chain: Write document hashes and versions
  Issuer->>App: Submit checklist
  App->>Store: Save submission and manifest
  App->>Chain: Commit manifest hash
  Verifier->>App: Open submitted property and evidence
  App->>Store: Create short-lived private file links
  Verifier->>Chain: Sign scoped document attestations
  Verifier->>App: Record decision and rationale
  App->>Store: Append review record
```

An issuer-created property appears in the verifier’s **Property intake** immediately. The **Evidence review queue** becomes actionable after the issuer uploads the eight required categories and submits the checklist. Issuers cannot review their own properties.

### Investor and receipt flow

```mermaid
flowchart LR
  Issuer[Issuer] -->|synthetic totals + receipt root| Epoch[Finalized distribution epoch]
  Epoch -->|root and account state| Explorer[Public explorer / RPC]
  Issuer -->|private receipt JSON| Investor[Investor]
  Investor --> Checker[Receipt proof checker]
  Explorer -->|expected Merkle root| Checker
  Checker -->|valid or invalid inclusion proof| Investor
```

A valid proof means the supplied receipt is included in the committed root. It is not evidence that money was paid or tax was remitted.

## Workspaces

| Workspace | Main actions |
| --- | --- |
| Issuer | Create a property; upload versioned evidence; submit a manifest; authorize verifier wallets; propose placement terms; create a distribution epoch and a private receipt bundle. |
| Verifier | Inspect submitted evidence through private links; sign document and terms attestations; record an approval, correction request, or rejection with a rationale. |
| Investor | Browse approved property metadata; use the research assistant; verify an issuer-provided receipt proof; optionally make a capped test-network transfer. |
| Administrator | Review workflow activity and grant or revoke roles for existing Auth accounts. |

The app’s approve/correction/rejection labels and review rationale are stored in Supabase. The on-chain attestation records a scoped `reviewed` or `needsCorrection` outcome. Proposal approval does not activate a token or create an investment sale.

## Run locally

Requirements: Node.js 22 and npm.

```powershell
git clone https://github.com/iykyk-vedant/Astitva_Estate.git
cd Astitva_Estate
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The public explorer at `/explore` works with its built-in fictional property scenario. Sign-in at `/login` and role dashboards require Supabase configuration. Run `npm run typecheck` and `npm run build` to check the application.

## Configure workspaces

1. Create a Supabase project. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`.
2. Run the SQL files in `supabase/migrations/` in filename order. They create role grants, workflow tables, row-level security policies, the private evidence bucket, the issuer checklist, and registry address fields.
3. Set `SUPABASE_SECRET_KEY` as a server-only value. It supports administrator tools; never expose it through a `NEXT_PUBLIC_` variable.
4. Create fictional accounts in Supabase Auth. A trusted project operator grants each role using the account’s Auth UUID:

   ```sql
   insert into public.user_roles (user_id, role)
   values ('00000000-0000-4000-8000-000000000001', 'issuer');
   ```

   Grant `verifier`, `investor`, or `admin` separately where needed. Admin access does not automatically grant another workspace role.

Private evidence accepts PDF, PNG, JPEG, and WebP files up to 10 MB. The issuer checklist has eight required categories and one optional category. Corrections append new document versions; review and audit entries are append-only.

## Solana and optional services

Issuer and verifier protocol writes use Solana devnet and a compatible browser wallet. Set `NEXT_PUBLIC_SOLANA_RPC_URL` if you need a different devnet RPC endpoint. Wallets sign their own transactions and need devnet SOL for transaction fees. The bundled IDL targets program `Bt9HpxHpiTwTg4iJpEn3hKKktakc6scc1hZNAdLKYwQs`.

For read-only explorer data, set `SOLANA_RPC_URL`, `SOLANA_ASSET_ADDRESS`, `SOLANA_OFFERING_ADDRESS`, and `SOLANA_EPOCH_ADDRESS` to accounts from the same deployment. `/api/registry` checks program ownership and asset/issuer relationships. It never signs transactions. If these values are absent, the explorer uses its local fictional scenario.

Optional features:

- **Investor research assistant:** set server-only `OPENAI_API_KEY` and optionally `OPENAI_MODEL`. Only the selected question and public registry facts are sent; private receipts and raw files are not sent.
- **Pollar test-network transfer:** set `NEXT_PUBLIC_POLLAR_API_KEY` from a Pollar app configured for Testnet and allow the local or hosted app origin. This separate, wallet-approved transfer does not create a registry record, investment, or distribution. Do not use real SOL.

## Data boundaries and limitations

- Supabase handles authentication, role assignments, property metadata, private files, detailed reviews, and workflow history.
- Solana stores asset and account relationships, versioned document hashes, offering state, verifier attestations, distribution totals, and receipt roots.
- The issuer’s identity mapping, source document truth, title status, eligibility, legal interpretation, rental accounting, tax treatment, and bank settlement remain off-chain.
- A document hash checks byte integrity; it does not prove authenticity or title. A receipt proof checks inclusion in a root; it does not prove payment.
- Offeree counters are not wallet-holder counts and do not implement a statutory offering limit.
- The application does not provide real KYC, title transfer, token-sale functionality, legal or tax determinations, or real-money settlement.

The companion [protocol README](https://github.com/iykyk-vedant/Astitva-Solana_RWA_Protocal) describes the Anchor program, SDK, local validator, and registry tests.
