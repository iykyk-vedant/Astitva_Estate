# Astitva Estate

A fictional Indian commercial-property lifecycle app for the Dev3pack Solana hackathon. The app connects the [Astitva registry protocol](https://github.com/iykyk-vedant/Astitva-Solana_RWA_Protocal) to an investor-facing view of property evidence, placement counters, distribution commitments, change alerts, and a local receipt proof. The default BKC property and all people and amounts are synthetic.

## Run locally

Prerequisite: Node.js 22 and npm 10.

```powershell
git clone https://github.com/iykyk-vedant/Astitva_Estate.git
cd Astitva_Estate
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000` for the landing page. The public registry explorer is at `http://localhost:3000/explore`; it runs an explicitly labeled fictional scenario without configuration. The receipt verifier uses the protocol SDK's canonical Merkle encoding and proof verification in the browser. Change the receipt amount on the Distribution screen to see verification fail.

## Role sign-in and workspaces

The app has issuer, verifier, investor, and admin dashboards at `/dashboard/issuer`, `/dashboard/verifier`, `/dashboard/investor`, and `/dashboard/admin`. Sign-in is at `/login`. The dashboards require a real Supabase Auth session and an operator-granted role. Each workspace displays only its role-specific tools; users must hold that exact role to open its route. Admin does not implicitly grant access to issuer, verifier, or investor workspaces. There is no self-service role selector or demo bypass. The public explorer remains available without signing in.

The role workspaces now have working data-backed actions:

- **Issuer:** create a fictional property, upload private evidence files, append document versions, submit a manifest for review, and propose fictional placement/rights text after an approval.
- **Verifier:** open private evidence through short-lived links, append an approval/correction/rejection with a rationale, and independently review a proposal. Issuers cannot review their own assets.
- **Investor:** view metadata and hashes only for approved demo records, use the existing research assistant, and check the local fictional receipt proof.
- **Admin:** view the workflow audit and grant/revoke roles for existing Supabase Auth users.

Document files are limited to PDF/PNG/JPEG/WebP and 10 MB, and stored in a private Supabase bucket. Corrections create a new version; review and audit entries are append-only. Demo proposal approval does not activate a token or create an investment offering.

To enable sign-in:

1. Create a Supabase project. Add its URL and **publishable** key as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Never put a secret key in a `NEXT_PUBLIC_` variable.
2. Run [`supabase/migrations/20261128_user_roles.sql`](supabase/migrations/20261128_user_roles.sql), then [`supabase/migrations/20261129_role_workflows.sql`](supabase/migrations/20261129_role_workflows.sql) in the project's SQL editor. The migrations create self-readable role grants, append-only workflow tables, RLS policies, and a private evidence bucket.
3. Set `SUPABASE_SECRET_KEY` as a **server-only sensitive** environment variable in local `.env.local` and the deployment environment. It enables the admin role tools and must never use a `NEXT_PUBLIC_` name.
4. Create fictional demo users in Supabase Auth. As a trusted project operator in the SQL editor, grant each user the appropriate role, replacing the example UUID with that user's Auth UUID:

```sql
insert into public.user_roles (user_id, role)
values ('00000000-0000-4000-8000-000000000001', 'issuer');
```

Repeat for `verifier`, `investor`, and `admin` as needed. Restart `npm run dev` after changing `.env.local`. Use fictional demo data and synthetic files only: no real KYC, title documents, investor records, payment, or token sale is implemented. Sign-in establishes workspace access but does not authorize Solana transactions or prove an investor's eligibility.

## Optional live Solana read

Set all four variables in `.env.local`: `SOLANA_RPC_URL`, `SOLANA_ASSET_ADDRESS`, `SOLANA_OFFERING_ADDRESS`, and `SOLANA_EPOCH_ADDRESS`. The bundled IDL targets program `Bt9HpxHpiTwTg4iJpEn3hKKktakc6scc1hZNAdLKYwQs`. Use addresses from the same deployment and network. The `/api/registry` endpoint verifies program ownership and cross-registry asset/issuer relationships, reads the three accounts, and loads document versions. It never signs a transaction. Live addresses and figures are labeled separately from the local fictional scenario. If RPC reads fail, the UI shows an error and retains the scenario.

The UI checks for account changes every 30 seconds and compares the current read with the last snapshot in the same browser. These alerts are informational; they cannot detect changes while no RPC is configured, nor guarantee that an external property record has changed. Solana public RPC endpoints can be rate limited; a dedicated RPC is recommended for a hosted demo.

## Optional AI briefing

Set `OPENAI_API_KEY` in `.env.local` and optionally `OPENAI_MODEL`. The key stays on the server. The Investor AI screen sends the selected question and public registry facts to the model through `/api/briefing`. No private receipt, investor identity, or raw document is sent. Model output is labeled as generated text and must be reviewed against the linked records. Without a key, the endpoint returns a clearly labeled guided briefing with fixed questions and limitations.

## What the app demonstrates

- Property document versions and explicit supersession in a fictional lifecycle.
- Administrative offering counts for offeree references, distinct from wallet holder counts.
- A local Merkle proof that detects a changed fictional receipt amount.
- Investor research prompts grounded in registry facts and a change summary.
- Optional read-only Solana account inspection using the protocol IDL.

The [protocol repository](https://github.com/iykyk-vedant/Astitva-Solana_RWA_Protocal) owns the Anchor programs and transaction-writing SDK. This application bundles the SDK's local proof verifier and the IDL. To demonstrate live registry state, deploy and seed the protocol separately, then enter its account addresses here.

## Checks

```powershell
npm run typecheck
npm run build
```

## Security and limitations

This is a hackathon prototype. A document hash checks byte integrity, not authenticity or property title. A Merkle proof checks inclusion in an epoch root, not rent receipt, payment, or tax remittance. Issuer-supplied figures and reviewer attestations are claims with stated scope. AI text is research assistance, not an eligibility decision or personalized investment advice. No real KYC, PAN, Aadhaar, private investor records, banking, token sale, or legal compliance determination is implemented. The default receipt root is local demo data and must not be confused with an optional live epoch root.
