import Link from "next/link";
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
    summary: "Track the fictional asset evidence, offering activity, and distribution commitments.",
    metrics: [
      { icon: FileText, label: "DOCUMENT VERSIONS", value: String(documents.length).padStart(2, "0"), note: "Append-only evidence history" },
      { icon: Users, label: "REGISTERED REFERENCES", value: String(offering.registered).padStart(2, "0"), note: "Fictional offeree references" },
      { icon: Landmark, label: "ALLOTMENTS", value: String(offering.allotted).padStart(2, "0"), note: "Placement scenario" },
      { icon: Activity, label: "DISTRIBUTION EPOCH", value: "01", note: "Local proof scenario" },
    ],
    features: [
      { id: "evidence", nav: "Evidence history", title: "Review committed documents", detail: "See the latest valuation, prior versions, and issuer commitments for the fictional property.", href: "/explore#Evidence", action: "Open evidence registry", icon: FileCheck2 },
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
      { icon: FileText, label: "EVIDENCE RECORDS", value: String(documents.length).padStart(2, "0"), note: "Fictional commitments" },
      { icon: FileCheck2, label: "SUPERSEDED VERSIONS", value: "01", note: "Valuation v1 retained" },
      { icon: SearchCheck, label: "REVIEW QUESTIONS", value: "03", note: "Source, changes, scope" },
      { icon: ShieldCheck, label: "LEGAL CONCLUSIONS", value: "OFF-CHAIN", note: "Outside this prototype" },
    ],
    features: [
      { id: "valuation-review", nav: "Valuation comparison", title: "Compare valuation versions", detail: "The issuer reports an area-assumption change in v2. Review the source documents and the prior commitment.", href: "/explore#Evidence", action: "Open evidence history", icon: SearchCheck },
      { id: "source-review", nav: "Source commitments", title: "Inspect source commitments", detail: "Check the title-search and lease commitments while keeping source authenticity separate from their hashes.", href: "/explore#Evidence", action: "Review committed sources", icon: FileText },
      { id: "review-scope", nav: "Review scope", title: "Record a bounded review", detail: "The prototype does not issue legal title, eligibility, or compliance determinations.", href: "/explore#Auditor", action: "Read record limitations", icon: ShieldCheck },
    ],
    insights: [
      { label: "LATEST CHANGE", title: "Valuation v2", body: "The stated area assumption changed. Confirm the issuer’s source and review scope independently.", value: documents[0].hash },
      { label: "VERIFIER BOUNDARY", title: "Attestation is scoped", body: "A verifier’s statement should identify what was checked and what remains outside the review." },
    ],
  },
  investor: {
    eyebrow: "INVESTOR RESEARCH",
    title: "Investor workspace",
    summary: "Explore public evidence, ask research questions, and check your receipt proof example.",
    metrics: [
      { icon: FileText, label: "PUBLIC DOCUMENTS", value: String(documents.length).padStart(2, "0"), note: "Fictional property evidence" },
      { icon: Landmark, label: "OFFERING STATUS", value: "OPEN", note: "Scenario only" },
      { icon: SearchCheck, label: "RECEIPT PROOF", value: proof ? "READY" : "UNAVAILABLE", note: "Local fictional receipt" },
      { icon: Sparkles, label: "RESEARCH BRIEFING", value: "READY", note: "Guided or AI generated" },
    ],
    features: [
      { id: "public-records", nav: "Public records", title: "Read the property evidence", detail: "Follow document versions and the fictional placement summary. Counts are offeree references, not token-holder totals.", href: "/explore#Evidence", action: "Explore public records", icon: FileText },
      { id: "research-assistant", nav: "Research assistant", title: "Ask evidence questions", detail: "Get a briefing grounded in public registry facts and use it to identify questions for the issuer.", href: "/explore#Investor%20AI", action: "Open research assistant", icon: Sparkles },
      { id: "receipt-check", nav: "Receipt verification", title: "Verify a fictional receipt", detail: `The local example shows a net entitlement of ${money(receipts[1].net)}. Proof inclusion does not show that payment occurred.`, href: "/explore#Distribution", action: "Check receipt proof", icon: SearchCheck },
    ],
    insights: [
      { label: "PROPERTY SUMMARY", title: asset.name, body: `${asset.type} · ${asset.place}`, value: asset.status },
      { label: "RESEARCH LIMIT", title: "Check the underlying evidence", body: "Hashes, AI summaries, and receipt proofs do not establish title, investment suitability, bank settlement, or tax remittance." },
    ],
  },
  admin: {
    eyebrow: "PROTOCOL OPERATIONS",
    title: "Admin workspace",
    summary: "Monitor registry coverage and account boundaries for the fictional lifecycle.",
    metrics: [
      { icon: Building2, label: "REGISTRY MODULES", value: "03", note: "Asset, placement, distribution" },
      { icon: Users, label: "DEFINED ROLES", value: "04", note: "Operator granted" },
      { icon: FileText, label: "EVIDENCE RECORDS", value: String(documents.length).padStart(2, "0"), note: "Versioned sample data" },
      { icon: LockKeyhole, label: "ROLE MUTATIONS", value: "DISABLED", note: "No in-app role editor" },
    ],
    features: [
      { id: "registry-status", nav: "Registry status", title: "Review registry references", detail: "Inspect the asset, offering, and distribution references used by this fictional scenario.", href: "/explore#Auditor", action: "Open registry references", icon: Activity },
      { id: "role-boundaries", nav: "Role boundaries", title: "Check access separation", detail: "Issuer, verifier, investor, and admin grants are stored separately and assigned by a trusted operator.", href: "/explore#Auditor", action: "Review authorization notes", icon: Users },
      { id: "audit-limitations", nav: "Audit limitations", title: "Understand the audit trail", detail: "The demo shows committed state and synthetic records. It does not provide a legal, payment, or title audit.", href: "/explore#Auditor", action: "Read record limitations", icon: LockKeyhole },
    ],
    insights: [
      { label: "SYSTEM SCOPE", title: "Read-only operations view", body: "This app has no account manager, role-grant control, or protocol mutation action." },
      { label: "DEMO DATA", title: asset.id, body: `${asset.name} · ${asset.status}`, value: "No real investor records" },
    ],
  },
};

export default async function RolePage({ params }: { params: Promise<{ role: string }> }) {
  const { role: value } = await params;
  if (!isRole(value)) redirect("/login");
  const { user } = await requireRole(value);
  const role = value;
  const workspace = workspaces[role];

  return (
    <div className="role-shell">
      <aside className="role-sidebar">
        <Link href="/" className="public-brand"><span><Building2 size={20}/></span><b>ASTITVA ESTATE</b></Link>
        <p>ROLE WORKSPACE</p>
        <div className="active-role"><ShieldCheck size={18}/>{role.toUpperCase()}</div>
        <nav aria-label={`${role} workspace navigation`}>
          <Link href={roleHome[role]} aria-current="page">Overview</Link>
          {workspace.features.map((feature) => <Link key={feature.id} href={`#feature-${feature.id}`}>{feature.nav}</Link>)}
        </nav>
        <div className="role-sidebar-bottom"><span>AUTHENTICATED ACCOUNT</span><b>{user.email ?? "Signed in"}</b><form action={signOut}><button type="submit">Sign out</button></form></div>
      </aside>
      <main className="role-main">
        <header className="role-top"><span>Workspace / <b>{role}</b></span><div><span className="role-network">FICTIONAL SCENARIO</span><Link href="/explore">Public explorer <ArrowUpRight size={15}/></Link><form action={signOut}><button className="role-top-signout" type="submit">Sign out</button></form></div></header>
        <div className="role-content">
          <div className="role-head"><span className="section-kicker">{workspace.eyebrow}</span><h1>{workspace.title}</h1><p>{workspace.summary}</p></div>
          <div className="role-context"><ShieldCheck size={19}/><span>This workspace shows features for your granted role. All property, offering, and receipt examples are synthetic.</span></div>
          <div className="role-stat-grid">{workspace.metrics.map((metric) => <Metric key={metric.label} {...metric}/>)}</div>
          <div className="role-layout">
            <section className="role-panel"><div className="role-panel-head"><span className="section-kicker">{role.toUpperCase()} FEATURES</span><h2>Workspace tools</h2><p>Choose a feature assigned to this workspace.</p></div>{workspace.features.map((feature) => <Task key={feature.id} feature={feature}/>)}</section>
            <div className="role-side">{workspace.insights.map((insight) => <section className="role-panel" key={insight.label}><span className="section-kicker">{insight.label}</span><h2>{insight.title}</h2><p>{insight.body}</p>{insight.value && <div className="role-fact"><span>DETAIL</span><b>{insight.value}</b></div>}</section>)}</div>
          </div>
        </div>
      </main>
    </div>
  );
}

function Metric({ icon: IconComponent, label, value, note }: Metric) {
  return <div className="role-metric"><div><span>{label}</span><IconComponent size={19}/></div><strong>{value}</strong><small>{note}</small></div>;
}

function Task({ feature }: { feature: Feature }) {
  const IconComponent = feature.icon;
  return <article id={`feature-${feature.id}`} className="role-task"><span><IconComponent size={19}/></span><div><b>{feature.title}</b><small>{feature.detail}</small><Link className="role-link" href={feature.href}>{feature.action} <ArrowUpRight size={15}/></Link></div></article>;
}
