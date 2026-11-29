"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Building2, FileCheck2, FileText, SearchCheck, ShieldCheck, Upload, Users } from "lucide-react";
import type { Role } from "../../lib/auth/roles";
import { PollarWallet } from "./pollar-wallet";

type Review = { id: string; decision: string; rationale: string; reviewer_id: string; created_at: string };
type Doc = { id: string; document_type: string; version: number; file_name: string; mime_type: string; size_bytes: number; sha256: string; supersedes_id: string | null; created_at: string };
type Submission = { id: string; document_ids: string[]; manifest_sha256: string; submitted_at: string; asset_reviews: Review[] };
type Proposal = { id: string; title: string; summary: string; rights_summary: string; created_at: string; offering_reviews: Review[] };
type Asset = { id: string; issuer_id: string; name: string; description: string; city: string; locality: string; property_type: string; area_sqft: number; created_at: string; asset_documents: Doc[]; asset_submissions: Submission[]; offering_proposals: Proposal[] };
type AuditEvent = { id: number; actor_role: string; event_type: string; target_id: string | null; details: Record<string, unknown>; created_at: string };
type UserRow = { id: string; email: string; roles: string[] };
type Props = { role: Role; userId: string; assets: Asset[]; auditEvents?: AuditEvent[]; interestProposalIds?: string[]; workflowError?: string | null };

const issuerEvidenceChecklist = [
  { type: "property_card", label: "Property card / survey extract", required: true },
  { type: "sale_deed", label: "Sale / conveyance deed placeholder", required: true },
  { type: "index_ii", label: "Index II registration summary", required: true },
  { type: "encumbrance_certificate", label: "Encumbrance search placeholder", required: true },
  { type: "approved_plans", label: "Approved building plans placeholder", required: true },
  { type: "occupancy_certificate", label: "Occupancy certificate placeholder", required: true },
  { type: "property_tax_receipt", label: "Property tax receipt placeholder", required: true },
  { type: "valuation_report", label: "Independent valuation placeholder", required: true },
  { type: "lease_agreement", label: "Lease / rent roll placeholder", required: false },
] as const;

export function RoleActions({ role, userId, assets, auditEvents = [], interestProposalIds = [], workflowError }: Props) {
  if (workflowError) return <div className="role-action-error" role="alert">{workflowError}</div>;
  if (role === "issuer") return <IssuerActions assets={assets}/>;
  if (role === "verifier") return <VerifierActions assets={assets} viewerId={userId}/>;
  if (role === "investor") return <InvestorActions assets={assets} interestProposalIds={interestProposalIds}/>;
  return <AdminActions events={auditEvents}/>;
}

function IssuerActions({ assets }: { assets: Asset[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function createAsset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true); setMessage("");
    try {
      const result = await api("/api/assets", "POST", {
        name: values.get("name"), description: values.get("description"), city: values.get("city"),
        locality: values.get("locality"), propertyType: values.get("propertyType"), areaSqft: values.get("areaSqft"),
        fictionalDemo: values.get("fictionalDemo") === "on",
      });
      setMessage(`Created ${result.asset.name}. Upload synthetic evidence to continue.`);
      form.reset(); router.refresh();
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }

  async function uploadEvidence(assetId: string, form: HTMLFormElement) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/assets/${assetId}/documents`, { method: "POST", body: new FormData(form) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Upload failed.");
      setMessage(`Added ${result.document.file_name} as version ${result.document.version}; SHA-256 ${result.document.sha256}.`);
      form.reset(); router.refresh();
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }

  async function submitAsset(assetId: string) {
    setBusy(true); setMessage("");
    try {
      const result = await api(`/api/assets/${assetId}/submit`, "POST", {});
      setMessage(`Submitted ${result.submission.document_ids?.length ?? "the current"} document(s) for independent review.`);
      router.refresh();
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }

  async function propose(assetId: string, form: HTMLFormElement) {
    setBusy(true); setMessage("");
    try {
      const values = new FormData(form);
      await api(`/api/assets/${assetId}/offerings`, "POST", { title: values.get("title"), summary: values.get("summary"), rightsSummary: values.get("rightsSummary"), fictionalDemo: values.get("fictionalDemo") === "on" });
      setMessage("Proposal added to the verifier queue. This does not create a sale or token.");
      form.reset(); router.refresh();
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }

  return <div className="role-action-stack">
    <section className="role-action-panel" id="feature-evidence">
      <Header icon={FileCheck2} title="Create a property record" detail="Create a property record, add versioned evidence, and submit its manifest for independent review."/>
      <IllustrativeRecordsNotice/>
      <form className="role-action-form" onSubmit={createAsset}>
        <Field label="Property name"><input className="role-action-input" name="name" minLength={3} maxLength={120} required placeholder="e.g. Astitva Meridian"/></Field>
        <div className="role-action-row"><Field label="City"><input className="role-action-input" name="city" required defaultValue="Mumbai"/></Field><Field label="Locality"><input className="role-action-input" name="locality" required defaultValue="Bandra Kurla Complex"/></Field></div>
        <div className="role-action-row"><Field label="Property type"><select className="role-action-input" name="propertyType"><option value="commercial">Commercial</option><option value="industrial">Industrial</option><option value="residential">Residential</option><option value="warehouse">Warehouse</option></select></Field><Field label="Area (sq ft)"><input className="role-action-input" name="areaSqft" type="number" min="1" max="10000000" step="0.01" required placeholder="42000"/></Field></div>
        <Field label="Property summary"><textarea className="role-action-input" name="description" rows={2} maxLength={1000} placeholder="Describe the property and its record scope"/></Field>
        <label className="role-action-check"><input type="checkbox" name="fictionalDemo" required/> I confirm this record uses illustrative information.</label>
        <button className="role-action-button" disabled={busy}>{busy ? "Saving…" : "Create property"}</button>
      </form>
    </section>

    <section className="role-action-panel" id="feature-placement">
        <Header icon={Upload} title="Evidence and offering workflow" detail="Match the nine document categories in the ETHGlobal issuer checklist: eight required and one optional. Use synthetic files only; approved records publish metadata only."/>
      {assets.length === 0 ? <Empty>No properties yet. Create a property record above to begin.</Empty> : assets.map((asset) => {
        const submission = latest(asset.asset_submissions);
        const review = submission ? latest(submission.asset_reviews) : null;
        const documents = [...(asset.asset_documents ?? [])].sort((a, b) => a.document_type.localeCompare(b.document_type) || a.version - b.version);
        const presentTypes = new Set(documents.map((doc) => doc.document_type));
        const requiredCount = issuerEvidenceChecklist.filter((item) => item.required && presentTypes.has(item.type)).length;
        const canPropose = review?.decision === "approved";
        return <article className="role-record" key={asset.id}>
          <div className="role-record-head"><div><h3>{asset.name}</h3><p>{asset.city} · {asset.locality} · {Number(asset.area_sqft).toLocaleString()} sq ft</p></div><Status value={review?.decision ?? (submission ? "awaiting_review" : "draft")}/></div>
          <div className="role-fact"><span>ASSET ID</span><code>{asset.id}</code></div>
          <div className="role-doc-list"><b>Issuer checklist · {requiredCount}/8 required categories uploaded</b>{issuerEvidenceChecklist.map((item) => <div className="role-doc-row" key={item.type}><span>{item.label} · {item.required ? "Required" : "Optional"}</span><Status value={presentTypes.has(item.type) ? "uploaded" : "missing"}/></div>)}</div>
          <div className="role-doc-list"><b>Evidence file versions</b>{documents.length ? documents.map((doc) => <div className="role-doc-row" key={doc.id}><span>{doc.document_type.replaceAll("_", " ")} · v{doc.version}</span><code>{doc.sha256.slice(0, 18)}…</code></div>) : <small>No evidence uploaded yet.</small>}</div>
          {submission && <p className="role-action-hint">Latest manifest · {submission.manifest_sha256.slice(0, 24)}… · submitted {date(submission.submitted_at)}</p>}
          {review?.rationale && <p className="role-action-hint">Verifier note: {review.rationale}</p>}
          <form className="role-action-upload" onSubmit={(event) => { event.preventDefault(); void uploadEvidence(asset.id, event.currentTarget); }}>
      <Field label="Checklist document category"><select className="role-action-input" name="documentType">{issuerEvidenceChecklist.map((item) => <option key={item.type} value={item.type}>{item.label} · {item.required ? "Required" : "Optional"}</option>)}<option value="distribution">Distribution statement · optional extra</option><option value="other">Additional evidence · optional</option></select></Field>
            <Field label="PDF or image · 10 MB max"><input className="role-action-input" type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp" required/></Field>
            <label className="role-action-check"><input type="checkbox" name="fictionalDemo" required/> Synthetic file only</label>
            <button className="role-action-button" disabled={busy}>Add evidence version</button>
          </form>
          <div className="role-action-row role-action-buttons"><button className="role-action-button" disabled={busy || requiredCount < 8} onClick={() => void submitAsset(asset.id)}>{requiredCount < 8 ? `Upload ${8 - requiredCount} more required categories` : "Submit checklist for review"}</button>{submission && review?.decision === "approved" && <span className="role-action-hint">This version has been independently approved.</span>}</div>
          {canPropose && <form className="role-action-form role-offering-form" onSubmit={(event) => { event.preventDefault(); void propose(asset.id, event.currentTarget); }}>
            <h4>Propose a reference placement</h4><Field label="Proposal title"><input className="role-action-input" name="title" minLength={3} maxLength={120} required placeholder="Placement proposal title"/></Field>
            <Field label="Summary"><textarea className="role-action-input" name="summary" minLength={10} maxLength={2000} rows={2} required placeholder="Describe the proposed placement."/></Field>
            <Field label="Rights summary"><textarea className="role-action-input" name="rightsSummary" minLength={10} maxLength={2000} rows={2} required placeholder="Summarize the proposed rights for review."/></Field>
            <label className="role-action-check"><input type="checkbox" name="fictionalDemo" required/> I confirm this proposal is illustrative and does not create a token or sale.</label>
            <button className="role-action-button" disabled={busy}>Send proposal to verifier</button>
          </form>}
          {asset.offering_proposals?.map((proposal) => { const decision = latest(proposal.offering_reviews); return <div className="role-doc-row" key={proposal.id}><span>{proposal.title}</span><Status value={decision?.decision ?? "proposed"}/></div>; })}
        </article>;
      })}
      {message && <p className="role-action-message" role="status">{message}</p>}
    </section>
    <section className="role-action-panel" id="feature-distributions"><Header icon={FileText} title="Distribution commitments" detail="The existing reference receipt verifier remains available for the local reference Merkle proof. This workspace does not execute payments or tax calculations."/><Link className="role-action-link" href="/explore#Distribution">Open receipt and distribution records <ArrowUpRight size={16}/></Link></section>
    <PollarWallet role="issuer"/>
  </div>;
}

function VerifierActions({ assets, viewerId }: { assets: Asset[]; viewerId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const submissions = useMemo(() => assets.flatMap((asset) => (asset.asset_submissions ?? []).map((submission) => ({ asset, submission, review: latest(submission.asset_reviews) }))).sort((a, b) => b.submission.submitted_at.localeCompare(a.submission.submitted_at)), [assets]);
  const pending = submissions.filter((item) => !item.review);
  const intake = assets.filter((asset) => !asset.asset_submissions?.length);
  const proposals = assets.flatMap((asset) => (asset.offering_proposals ?? []).map((proposal) => ({ asset, proposal, review: latest(proposal.offering_reviews) }))).filter((item) => !item.review);

  async function reviewAsset(assetId: string, submissionId: string, form: HTMLFormElement) {
    setBusy(true); setMessage("");
    try {
      const values = new FormData(form);
      await api(`/api/assets/${assetId}/review`, "POST", { submissionId, decision: values.get("decision"), rationale: values.get("rationale") });
      setMessage("Review appended to the record."); form.reset(); router.refresh();
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }

  async function reviewProposal(proposalId: string, form: HTMLFormElement) {
    setBusy(true); setMessage("");
    try {
      const values = new FormData(form);
      await api(`/api/offerings/${proposalId}/review`, "POST", { decision: values.get("decision"), rationale: values.get("rationale") });
      setMessage("Proposal review appended."); form.reset(); router.refresh();
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }

  return <div className="role-action-stack">
    <section className="role-action-panel" id="feature-property-intake">
      <div className="role-record-head"><Header icon={Building2} title="Issuer property intake" detail="Property records appear here as soon as an issuer creates them. Evidence review opens after the issuer uploads the required checklist and submits it."/><button className="role-action-button secondary" onClick={() => router.refresh()}>Refresh queue</button></div>
      {intake.length === 0 ? <Empty>No properties are waiting for an evidence checklist.</Empty> : intake.map((asset) => {
        const isOwnAsset = asset.issuer_id === viewerId;
        return <article className="role-record" key={asset.id}>
          <div className="role-record-head"><div><h3>{asset.name}</h3><p>{asset.city} · {asset.locality} · {asset.property_type} · {Number(asset.area_sqft).toLocaleString()} sq ft</p></div><Status value={isOwnAsset ? "own_record" : "awaiting_evidence"}/></div>
          {asset.description && <p className="role-action-hint">{asset.description}</p>}
          <p className="role-action-hint">Created {date(asset.created_at)} · no evidence packet has been submitted for review yet.</p>
          {isOwnAsset && <p className="role-action-warning">This record belongs to your account. A different verifier must perform the review.</p>}
        </article>;
      })}
    </section>
    <section className="role-action-panel" id="feature-valuation-review"><Header icon={SearchCheck} title="Evidence review queue" detail="Review submitted versions, inspect private files, and append a scoped decision. Issuers cannot review their own assets."/>
      {pending.length === 0 ? <Empty>No evidence submissions are waiting for review.</Empty> : pending.map(({ asset, submission }) => <article className="role-record" key={submission.id}>
        <div className="role-record-head"><div><h3>{asset.name}</h3><p>{asset.city} · {asset.locality} · {asset.property_type} · {Number(asset.area_sqft).toLocaleString()} sq ft · {submission.document_ids.length} versioned document(s)</p></div><Status value="awaiting_review"/></div>
        {asset.description && <p className="role-action-hint">{asset.description}</p>}
        <div className="role-fact"><span>SUBMISSION MANIFEST</span><code>{submission.manifest_sha256}</code></div>
        <div className="role-doc-list">{(asset.asset_documents ?? []).filter((doc) => submission.document_ids.includes(doc.id)).map((doc) => <div className="role-doc-row" key={doc.id}><span>{doc.document_type.replaceAll("_", " ")} · v{doc.version} · {doc.file_name}</span><a href={`/api/assets/${asset.id}/documents/${doc.id}/download`} target="_blank" rel="noreferrer">Open private file ↗</a><code>SHA-256 · {doc.sha256}</code></div>)}</div>
        {asset.issuer_id === viewerId ? <p className="role-action-warning">This is your property record. Self-review is disabled; sign in with a separate verifier account to review it.</p> :
          <form className="role-action-form" onSubmit={(event) => { event.preventDefault(); void reviewAsset(asset.id, submission.id, event.currentTarget); }}>
          <Field label="Decision"><select className="role-action-input" name="decision"><option value="approved">Approve this evidence submission</option><option value="changes_requested">Request a correction</option><option value="rejected">Reject this submission</option></select></Field>
          <Field label="Review rationale · at least 10 characters"><textarea className="role-action-input" name="rationale" minLength={10} maxLength={2000} rows={3} required placeholder="Describe the review scope and any findings."/></Field>
          <button className="role-action-button" disabled={busy}>Append evidence review</button>
        </form>}
      </article>)}
    </section>
    <section className="role-action-panel" id="feature-offering-review"><Header icon={FileCheck2} title="Placement proposal reviews" detail="Review issuer proposal descriptions and rights summaries. Approval records do not activate a token or an investment offering."/>
      {proposals.length === 0 ? <Empty>No placement proposals are waiting for review.</Empty> : proposals.map(({ asset, proposal }) => <article className="role-record" key={proposal.id}><div className="role-record-head"><div><h3>{proposal.title}</h3><p>{asset.name} · {date(proposal.created_at)}</p></div><Status value="proposed"/></div><p className="role-action-hint">{proposal.summary}</p><p className="role-action-hint"><b>Proposed rights:</b> {proposal.rights_summary}</p><form className="role-action-form" onSubmit={(event) => { event.preventDefault(); void reviewProposal(proposal.id, event.currentTarget); }}><Field label="Decision"><select className="role-action-input" name="decision"><option value="approved">Approve proposal description</option><option value="changes_requested">Request changes</option><option value="rejected">Reject proposal</option></select></Field><Field label="Rationale"><textarea className="role-action-input" name="rationale" minLength={10} maxLength={2000} rows={2} required/></Field><button className="role-action-button" disabled={busy}>Append proposal review</button></form></article>)}
    </section>
    <section className="role-action-panel" id="feature-review-scope"><Header icon={ShieldCheck} title="Review boundaries" detail="A file hash verifies the bytes supplied. It does not prove a document’s authenticity, property title, legal compliance, eligibility, or settlement."/><Link className="role-action-link" href="/explore#Auditor">Read platform limitations <ArrowUpRight size={16}/></Link></section>
    {message && <p className="role-action-message" role="status">{message}</p>}
  </div>;
}

function InvestorActions({ assets, interestProposalIds }: { assets: Asset[]; interestProposalIds: string[] }) {
  const router = useRouter();
  const [busyProposal, setBusyProposal] = useState("");
  const [message, setMessage] = useState("");
  async function registerInterest(proposalId: string) {
    setBusyProposal(proposalId); setMessage("");
    try {
      const result = await api(`/api/offerings/${proposalId}/interest`, "POST", {});
      setMessage(result.alreadyRegistered ? "Your interest is already recorded." : "Interest recorded. This does not create an order or reservation.");
      router.refresh();
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusyProposal(""); }
  }
  return <div className="role-action-stack">
    <section className="role-action-panel" id="feature-public-records"><Header icon={FileText} title="Approved public property records" detail="Only metadata for independently approved submissions is shown. Uploaded evidence files remain private."/>
      {assets.length === 0 ? <Empty>No approved records are available yet.</Empty> : assets.map((asset) => { const submission = latest(asset.asset_submissions); const approvedProposals = (asset.offering_proposals ?? []).filter((proposal) => latest(proposal.offering_reviews)?.decision === "approved"); return <article className="role-record" key={asset.id}><div className="role-record-head"><div><h3>{asset.name}</h3><p>{asset.city} · {asset.locality} · {asset.property_type} · {Number(asset.area_sqft).toLocaleString()} sq ft</p></div><Status value="approved"/></div><p>{asset.description}</p><div className="role-doc-list"><b>Committed evidence metadata</b>{(asset.asset_documents ?? []).filter((doc) => submission?.document_ids.includes(doc.id)).map((doc) => <div className="role-doc-row" key={doc.id}><span>{doc.document_type.replaceAll("_", " ")} · v{doc.version}</span><code>SHA-256 · {doc.sha256}</code></div>)}</div><div className="role-fact"><span>MANIFEST COMMITMENT</span><code>{submission?.manifest_sha256}</code></div>{approvedProposals.length > 0 && <div className="role-doc-list"><b>Approved proposals</b>{approvedProposals.map((proposal) => <div className="role-record" key={proposal.id}><h3>{proposal.title}</h3><p>{proposal.summary}</p><p><b>Proposed rights:</b> {proposal.rights_summary}</p><button className="role-action-button" disabled={busyProposal === proposal.id || interestProposalIds.includes(proposal.id)} onClick={() => void registerInterest(proposal.id)}>{interestProposalIds.includes(proposal.id) ? "Interest recorded" : busyProposal === proposal.id ? "Recording…" : "Register interest"}</button></div>)}</div>}</article>; })}
    </section>
    <p className="role-action-warning">This is an expression of interest only. It does not reserve an allocation, create an order, collect funds, or request KYC or wallet details.</p>
    {message && <p className="role-action-message" role="status">{message}</p>}
    <section className="role-action-panel" id="feature-research-assistant"><Header icon={SearchCheck} title="Research assistant" detail="Ask questions about public property records. AI output remains a prompt for independent review."/><Link className="role-action-link" href="/explore#Investor%20AI">Open research assistant <ArrowUpRight size={16}/></Link></section>
    <section className="role-action-panel" id="feature-receipt-check"><Header icon={ShieldCheck} title="Receipt proof checker" detail="Check the local synthetic Merkle receipt example. Inclusion is not evidence of bank settlement or tax remittance."/><Link className="role-action-link" href="/explore#Distribution">Open receipt checker <ArrowUpRight size={16}/></Link></section>
    <PollarWallet role="investor"/>
  </div>;
}

function AdminActions({ events }: { events: AuditEvent[] }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyEmail, setBusyEmail] = useState("");
  const [roleByUser, setRoleByUser] = useState<Record<string, Role>>({});
  const router = useRouter();

  async function loadUsers() {
    setLoading(true); setError("");
    try { const result = await api("/api/admin/roles", "GET"); setUsers(result.users); }
    catch (error) { setError(errorMessage(error)); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadUsers(); }, []);

  async function changeRole(email: string, action: "grant" | "revoke") {
    const role = roleByUser[email] ?? "investor";
    setBusyEmail(email); setMessage("");
    try { await api("/api/admin/roles", "POST", { email, role, action }); setMessage(`${role} role ${action === "grant" ? "granted" : "revoked"} for ${email}.`); await loadUsers(); router.refresh(); }
    catch (error) { setError(errorMessage(error)); }
    finally { setBusyEmail(""); }
  }

  return <div className="role-action-stack">
    <section className="role-action-panel" id="feature-role-management"><Header icon={Users} title="Trusted role management" detail="Grant or revoke roles for existing Supabase Auth accounts. New accounts must be created in Supabase first."/><p className="role-action-warning">Role changes are privileged and recorded in the audit history. Never grant a role to an account you have not verified.</p>{loading ? <Empty>Loading accounts…</Empty> : error ? <p className="role-action-error" role="alert">{error}</p> : users.length === 0 ? <Empty>No Supabase Auth accounts were found.</Empty> : users.map((user) => <article className="role-record role-admin-user" key={user.id}><div><h3>{user.email || "No email"}</h3><small>{user.id}</small><p>Current roles: {user.roles.length ? user.roles.join(", ") : "none"}</p></div><div className="role-admin-controls"><select aria-label={`Role for ${user.email}`} className="role-action-input" value={roleByUser[user.email] ?? "investor"} onChange={(event) => setRoleByUser((current) => ({ ...current, [user.email]: event.target.value as Role }))}><option value="issuer">Issuer</option><option value="verifier">Verifier</option><option value="investor">Investor</option><option value="admin">Admin</option></select><button className="role-action-button" disabled={!!busyEmail} onClick={() => void changeRole(user.email, "grant")}>{busyEmail === user.email ? "Saving…" : "Grant"}</button><button className="role-action-button secondary" disabled={!!busyEmail || !user.roles.includes(roleByUser[user.email] ?? "investor")} onClick={() => void changeRole(user.email, "revoke")}>Revoke</button></div></article>)}{message && <p className="role-action-message" role="status">{message}</p>}</section>
    <section className="role-action-panel" id="feature-audit-activity"><Header icon={ShieldCheck} title="Recent audit activity" detail="Append-only events from property, evidence, review, proposal, and role workflows."/>{events.length ? events.map((event) => <div className="role-doc-row" key={event.id}><span>{event.event_type.replaceAll("_", " ")} · {event.actor_role}</span><small>{date(event.created_at)}</small><code>{event.target_id ?? "—"}</code></div>) : <Empty>No workflow events recorded yet.</Empty>}</section>
    <section className="role-action-panel" id="feature-product-boundaries"><Header icon={FileText} title="Operating boundaries" detail="This workspace supports recordkeeping and review. It does not issue a security token, transfer title, collect investor KYC, or move funds."/></section>
  </div>;
}

function Header({ icon: Icon, title, detail }: { icon: typeof FileText; title: string; detail: string }) {
  return <div className="role-action-header"><span><Icon size={19}/></span><div><h2>{title}</h2><p>{detail}</p></div></div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="role-action-field"><span>{label}</span>{children}</label>;
}

function IllustrativeRecordsNotice() {
  return <p className="role-action-warning">This environment uses illustrative property records. Upload synthetic files only; never upload real title deeds, contracts, tax IDs, bank details, or investor information.</p>;
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="role-action-empty">{children}</p>;
}

function Status({ value }: { value: string }) {
  const text = value.replaceAll("_", " ");
  return <span className={`role-action-status ${text === "approved" ? "approved" : text === "rejected" ? "rejected" : ""}`}>{text}</span>;
}

function latest<T extends { created_at?: string; submitted_at?: string }>(items?: T[] | null): T | null {
  if (!items?.length) return null;
  return [...items].sort((a, b) => (b.created_at ?? b.submitted_at ?? "").localeCompare(a.created_at ?? a.submitted_at ?? ""))[0];
}

function date(value: string) { return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
function errorMessage(error: unknown) { return error instanceof Error ? error.message : "Action failed. Please try again."; }

async function api(path: string, method: "GET" | "POST", body?: unknown): Promise<any> {
  const response = await fetch(path, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Action failed.");
  return result;
}
