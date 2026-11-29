import Link from "next/link";
import BrandLogo from "../../brand-logo";
import { redirect } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Building2,
  FileCheck2,
  FileText,
  Landmark,
  LockKeyhole,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { signOut } from "../../login/actions";
import { RoleActions } from "../role-actions";
import { isRole, roleHome, type Role } from "../../../lib/auth/roles";
import { requireRole } from "../../../lib/auth/session";
import { asset, documents, offering, proof, receipts, money } from "../../../lib/scenario";

type Icon = typeof Building2;
type Feature = { id: string; nav: string; title: string; detail: string; href: string; action: string; icon: Icon };
type Metric = { icon: Icon; label: string; value: string; note: string };
type Insight = { label: string; title: string; body: string; value?: string };
type Workspace = {
  eyebrow: string;
  title: string;
  summary: string;
  metrics: Metric[];
  features: Feature[];
  insights: Insight[];
};

const workspaces: Record<Role, Workspace> = {
  issuer: {
    eyebrow: "ASSET OPERATIONS",
    title: "Issuer workspace",
    summary: "Track property evidence, placement activity, and distribution records.",
    metrics: [
      { icon: FileText, label: "DOCUMENT VERSIONS", value: String(documents.length).padStart(2, "0"), note: "Append-only evidence history" },
      { icon: Users, label: "REGISTERED REFERENCES", value: String(offering.registered).padStart(2, "0"), note: "Illustrative offeree references" },
      { icon: Landmark, label: "ALLOTMENTS", value: String(offering.allotted).padStart(2, "0"), note: "Placement reference records" },
      { icon: Activity, label: "DISTRIBUTION EPOCH", value: "01", note: "Reference proof" },
    ],
    features: [
      { id: "evidence", nav: "Evidence history", title: "Review committed documents", detail: "See the latest valuation, prior versions, and issuer commitments for this property record.", href: "/explore#Evidence", action: "Open evidence registry", icon: FileCheck2 },
      { id: "placement", nav: "Placement tracker", title: "Follow placement activity", detail: `${offering.registered} registered, ${offering.invited} invited, ${offering.applied} applied, and ${offering.allotted} allotted references.`, href: "/explore#Placement", action: "Open placement record", icon: Landmark },
      { id: "distributions", nav: "Distribution records", title: "Inspect distribution commitments", detail: "Review the local epoch and its Merkle root. The record is not proof of payment or tax remittance.", href: "/explore#Distribution", action: "Open distribution record", icon: Activity },
    ],
    insights: [
      { label: "ASSET RECORD", title: asset.name, body: `${asset.id} · ${asset.place}`, value: asset.area },
      { label: "ISSUER BOUNDARY", title: "Evidence stays versioned", body: "Corrections should create superseding records. A hash checks byte integrity, not title or document authenticity." },
    ],
  },
  verifier: {
    eyebrow: "INDEPENDENT REVIEW",
    title: "Verifier workspace",
    summary: "Review issuer evidence and make each attestation’s scope clear.",
    metrics: [
      { icon: FileText, label: "EVIDENCE RECORDS", value: String(documents.length).padStart(2, "0"), note: "Illustrative commitments" },
      { icon: FileCheck2, label: "SUPERSEDED VERSIONS", value: "01", note: "Valuation v1 retained" },
      { icon: SearchCheck, label: "REVIEW QUESTIONS", value: "03", note: "Source, changes, scope" },
      { icon: ShieldCheck, label: "LEGAL CONCLUSIONS", value: "OFF-CHAIN", note: "Not assessed on-chain" },
    ],
    features: [
      { id: "valuation-review", nav: "Valuation comparison", title: "Compare valuation versions", detail: "The issuer reports an area-assumption change in v2. Review the source documents and the prior commitment.", href: "/explore#Evidence", action: "Open evidence history", icon: SearchCheck },
      { id: "offering-review", nav: "Placement proposals", title: "Review placement proposals", detail: "Assess the issuer’s submitted summary and rights description without activating a token or sale.", href: "/explore#Placement", action: "Open proposal context", icon: FileText },
      { id: "review-scope", nav: "Review scope", title: "Record a bounded review", detail: "This workspace does not issue legal title, eligibility, or compliance determinations.", href: "/explore#Auditor", action: "Read record limitations", icon: ShieldCheck },
    ],
    insights: [
      { label: "LATEST CHANGE", title: "Valuation v2", body: "The stated area assumption changed. Confirm the issuer’s source and review scope independently.", value: documents[0].hash },
      { label: "VERIFIER BOUNDARY", title: "Attestation is scoped", body: "A verifier’s statement should identify what was checked and what remains outside the review." },
    ],
  },
  investor: {
    eyebrow: "INVESTOR RESEARCH",
    title: "Investor workspace",
    summary: "Explore public evidence, ask research questions, and check your receipt proof.",
    metrics: [
      { icon: FileText, label: "PUBLIC DOCUMENTS", value: String(documents.length).padStart(2, "0"), note: "Illustrative property records" },
      { icon: Landmark, label: "OFFERING STATUS", value: "OPEN", note: "Illustrative record" },
      { icon: SearchCheck, label: "RECEIPT PROOF", value: proof ? "READY" : "UNAVAILABLE", note: "Illustrative receipt record" },
      { icon: Sparkles, label: "RESEARCH BRIEFING", value: "READY", note: "Guided or AI generated" },
    ],
    features: [
      { id: "public-records", nav: "Public records", title: "Read the property evidence", detail: "Follow document versions and the placement summary. Counts are offeree references, not token-holder totals.", href: "/explore#Evidence", action: "Explore public records", icon: FileText },
      { id: "research-assistant", nav: "Research assistant", title: "Ask evidence questions", detail: "Get a briefing grounded in public registry facts and use it to identify questions for the issuer.", href: "/explore#Investor%20AI", action: "Open research assistant", icon: Sparkles },
      { id: "receipt-check", nav: "Receipt verification", title: "Verify a receipt record", detail: `The reference record shows a net entitlement of ${money(receipts[1].net)}. Proof inclusion does not show that payment occurred.`, href: "/explore#Distribution", action: "Check receipt proof", icon: SearchCheck },
    ],
    insights: [
      { label: "PROPERTY SUMMARY", title: asset.name, body: `${asset.type} · ${asset.place}`, value: asset.status },
      { label: "RESEARCH LIMIT", title: "Check the underlying evidence", body: "Hashes, AI summaries, and receipt proofs do not establish title, investment suitability, bank settlement, or tax remittance." },
    ],
  },
  admin: {
    eyebrow: "PROTOCOL OPERATIONS",
    title: "Admin workspace",
    summary: "Monitor registry coverage, access controls, and workflow activity.",
    metrics: [
      { icon: Building2, label: "REGISTRY MODULES", value: "03", note: "Asset, placement, distribution" },
      { icon: Users, label: "DEFINED ROLES", value: "04", note: "Operator granted" },
      { icon: FileText, label: "EVIDENCE RECORDS", value: String(documents.length).padStart(2, "0"), note: "Versioned illustrative records" },
      { icon: LockKeyhole, label: "ROLE MUTATIONS", value: "DISABLED", note: "No in-app role editor" },
    ],
    features: [
      { id: "role-management", nav: "User and role management", title: "Manage trusted roles", detail: "Grant or revoke workspace roles for existing Supabase Auth users.", href: "/explore#Auditor", action: "Read authorization notes", icon: Users },
      { id: "audit-activity", nav: "Audit activity", title: "Inspect the workflow audit", detail: "Review append-only property, evidence, decision, proposal, and role events.", href: "/explore#Auditor", action: "Review audit limits", icon: Activity },
      { id: "product-boundaries", nav: "Platform boundaries", title: "Review platform limitations", detail: "No real title, KYC, payment, token issuance, or legal determination is implemented.", href: "/explore#Auditor", action: "Read record limitations", icon: LockKeyhole },
    ],
    insights: [
      { label: "SYSTEM SCOPE", title: "Read-only operations view", body: "This app has no account manager, role-grant control, or protocol mutation action." },
      { label: "ILLUSTRATIVE DATA", title: asset.id, body: `${asset.name} · ${asset.status}`, value: "No real investor records" },
    ],
  },
};

export default async function RolePage({ params }: { params: Promise<{ role: string }> }) {
  const { role: value } = await params;
  if (!isRole(value)) redirect("/login");
  const { user, client } = await requireRole(value);
  const role = value;
  const workspace = workspaces[role];
  let assetQuery = client.from("demo_assets").select("id,issuer_id,name,description,city,locality,property_type,area_sqft,created_at,asset_documents(id,document_type,version,file_name,mime_type,size_bytes,sha256,supersedes_id,created_at),asset_submissions(id,document_ids,manifest_sha256,submitted_at,asset_reviews(id,decision,rationale,reviewer_id,created_at)),offering_proposals(id,title,summary,rights_summary,created_at,offering_reviews(id,decision,rationale,reviewer_id,created_at))");
  if (role === "issuer") assetQuery = assetQuery.eq("issuer_id", user.id);
  const assetResult = await assetQuery.order("created_at", { ascending: false });
  const assets = assetResult.data ?? [];
  const auditResult = role === "admin"
    ? await client.from("workflow_audit_events").select("id,actor_role,event_type,target_id,details,created_at").order("created_at", { ascending: false }).limit(40)
    : { data: [], error: null };
  const interestResult = role === "investor"
    ? await client.from("demo_interest_requests").select("proposal_id").eq("investor_id", user.id)
    : { data: [], error: null };
  const latest = <T extends { created_at: string }>(items?: T[] | null) => items?.length ? [...items].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] : null;
  const pendingAssetReviews = assets.filter((item) => item.issuer_id !== user.id).flatMap((item) => item.asset_submissions ?? []).filter((submission) => !latest(submission.asset_reviews)).length;
  const pendingOfferingReviews = assets.filter((item) => item.issuer_id !== user.id).flatMap((item) => item.offering_proposals ?? []).filter((proposal) => !latest(proposal.offering_reviews)).length;
  const dynamicMetrics: Record<Role, Metric[]> = {
    issuer: [
      { icon: Building2, label: "MY PROPERTIES", value: String(assets.length).padStart(2, "0"), note: "Illustrative asset records" },
      { icon: FileText, label: "EVIDENCE VERSIONS", value: String(assets.reduce((count, item) => count + (item.asset_documents?.length ?? 0), 0)).padStart(2, "0"), note: "Private uploaded files" },
      { icon: FileCheck2, label: "SUBMISSIONS", value: String(assets.reduce((count, item) => count + (item.asset_submissions?.length ?? 0), 0)).padStart(2, "0"), note: "Sent for independent review" },
      { icon: Landmark, label: "PROPOSALS", value: String(assets.reduce((count, item) => count + (item.offering_proposals?.length ?? 0), 0)).padStart(2, "0"), note: "Illustrative placement records" },
    ],
    verifier: [
      { icon: SearchCheck, label: "EVIDENCE QUEUE", value: String(pendingAssetReviews).padStart(2, "0"), note: "Waiting for a review" },
      { icon: Landmark, label: "PROPOSAL QUEUE", value: String(pendingOfferingReviews).padStart(2, "0"), note: "Waiting for a review" },
      { icon: FileText, label: "EVIDENCE RECORDS", value: String(assets.reduce((count, item) => count + (item.asset_documents?.length ?? 0), 0)).padStart(2, "0"), note: "Private review files" },
      { icon: ShieldCheck, label: "SELF-REVIEW", value: "BLOCKED", note: "Separation of duties" },
    ],
    investor: [
      { icon: Building2, label: "APPROVED ASSETS", value: String(assets.length).padStart(2, "0"), note: "Approved reference records" },
      { icon: FileText, label: "EVIDENCE COMMITMENTS", value: String(assets.reduce((count, item) => count + (item.asset_documents?.length ?? 0), 0)).padStart(2, "0"), note: "Metadata and hashes only" },
      { icon: Landmark, label: "APPROVED PROPOSALS", value: String(assets.reduce((count, item) => count + (item.offering_proposals?.filter((proposal) => latest(proposal.offering_reviews)?.decision === "approved").length ?? 0), 0)).padStart(2, "0"), note: "No token or sale" },
      { icon: SearchCheck, label: "RECEIPT CHECKER", value: "READY", note: "Local illustrative proof" },
    ],
    admin: [
      { icon: Building2, label: "ASSET RECORDS", value: String(assets.length).padStart(2, "0"), note: "Illustrative workflow records" },
      { icon: FileText, label: "EVIDENCE VERSIONS", value: String(assets.reduce((count, item) => count + (item.asset_documents?.length ?? 0), 0)).padStart(2, "0"), note: "Private files" },
      { icon: ShieldCheck, label: "REVIEW EVENTS", value: String(assets.reduce((count, item) => count + item.asset_submissions?.reduce((total, submission) => total + (submission.asset_reviews?.length ?? 0), 0) + item.offering_proposals?.reduce((total, proposal) => total + (proposal.offering_reviews?.length ?? 0), 0), 0)).padStart(2, "0"), note: "Append-only decisions" },
      { icon: Activity, label: "AUDIT EVENTS", value: String(auditResult.data?.length ?? 0).padStart(2, "0"), note: "Latest retained records" },
    ],
  };
  const loadError = assetResult.error || auditResult.error || interestResult.error;

  return (
    <div className="role-shell">
      <aside className="role-sidebar">
        <Link href="/" className="public-brand" aria-label="Astitva Estate home"><BrandLogo/></Link>
        <p>ROLE WORKSPACE</p>
        <div className="active-role"><ShieldCheck size={18}/>{role.toUpperCase()}</div>
        <nav aria-label={`${role} workspace navigation`}>
          <Link href={roleHome[role]} aria-current="page">Overview</Link>
          {workspace.features.map((feature) => <Link key={feature.id} href={`#feature-${feature.id}`}>{feature.nav}</Link>)}
        </nav>
        <div className="role-sidebar-bottom"><span>AUTHENTICATED ACCOUNT</span><b>{user.email ?? "Signed in"}</b><form action={signOut}><button type="submit">Sign out</button></form></div>
      </aside>
      <main className="role-main">
        <header className="role-top"><span>Workspace / <b>{role}</b></span><div><span className="role-network">REFERENCE DATA</span><Link href="/explore">Public explorer <ArrowUpRight size={15}/></Link><form action={signOut}><button className="role-top-signout" type="submit">Sign out</button></form></div></header>
        <div className="role-content">
          <div className="role-head"><span className="section-kicker">{workspace.eyebrow}</span><h1>{workspace.title}</h1><p>{workspace.summary}</p></div>
          <div className="role-context"><ShieldCheck size={19}/><span>This workspace is tailored to your assigned role. Illustrative records are clearly identified; live chain data is shown separately.</span></div>
          <div className="role-stat-grid">{dynamicMetrics[role].map((metric) => <Metric key={metric.label} {...metric}/>)}</div>
          <RoleActions role={role} userId={user.id} assets={assets} auditEvents={auditResult.data ?? []} interestProposalIds={(interestResult.data ?? []).map((row) => row.proposal_id)} workflowError={loadError ? "Role workflows are not installed yet. Apply all migrations in supabase/migrations to the connected Supabase project." : null}/>
        </div>
      </main>
    </div>
  );
}

function Metric({ icon: IconComponent, label, value, note }: Metric) {
  return <div className="role-metric"><div><span>{label}</span><IconComponent size={19}/></div><strong>{value}</strong><small>{note}</small></div>;
}
