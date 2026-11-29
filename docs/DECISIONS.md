# Decisions

## Role workflow actions

- Adapt the issuer, verifier, investor, and admin role actions from `D:\Ethglobal` to Astitva's fictional Solana registry demo; do not copy its Hedera/token issuance, KYC, payments, private user data, credentials, or network configuration.
- Mirror Ethglobal's nine issuer evidence categories as checklist labels (eight required, one optional); require the eight required categories before submission. These are fictional demo placeholders, not legal diligence criteria or title/compliance determinations, and uploads must be synthetic files only.
- Issuer property records, document metadata, evidence manifests, verifier decisions, and placement proposals are persisted in Supabase. Evidence files use a private bucket. Corrections append a new version and reviews append decisions instead of overwriting evidence.
- Verifier decisions are scoped attestations only. A hash confirms byte integrity; it does not establish authenticity, title, legal compliance, eligibility, settlement, or tax remittance.
- Investors can read metadata and hashes for approved fictional records, but not download private evidence. No investment order, wallet binding, KYC flow, payment, or token issuance is added to this MVP.
- Admin role management requires an exact `admin` grant and a server-only Supabase secret. Admin does not implicitly open other role workspaces.
