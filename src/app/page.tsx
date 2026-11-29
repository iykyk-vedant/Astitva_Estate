import Link from "next/link";
import BrandLogo from "./brand-logo";
import { Activity, ArrowDownRight, ArrowUpRight, Building2, FileCheck2, Fingerprint, Landmark, Layers3, SearchCheck, ShieldCheck, Sparkles, Users } from "lucide-react";

const workspaces = [
  { title: "Issuer", detail: "Structure asset records, manage evidence versions, and track submissions.", icon: Building2 },
  { title: "Verifier", detail: "Review source material and append scoped, attributable decisions.", icon: ShieldCheck },
  { title: "Investor", detail: "Explore public records, compare changes, and research with context.", icon: Users },
  { title: "Administrator", detail: "Manage workspace access and monitor workflow activity.", icon: Activity },
];

export default function Landing() {
  return <main className="landing">
    <header className="public-header">
      <Link href="/" className="public-brand" aria-label="Astitva Estate home"><BrandLogo/></Link>
      <nav aria-label="Main navigation"><a href="#platform">Platform</a><a href="#workspaces">Workspaces</a><Link href="/explore">Registry explorer</Link></nav>
      <Link href="/login" className="header-login">Sign in <ArrowUpRight size={16}/></Link>
    </header>

    <section className="landing-hero">
      <div className="hero-text">
        <span className="section-kicker"><i/> PROPERTY RECORDS · SOLANA</span>
        <h1>Property records,<br/>built for <em>clarity.</em></h1>
        <p>Coordinate asset evidence, independent review, placement activity, and distribution records through one structured workspace.</p>
        <div className="hero-actions"><Link href="/explore" className="hero-primary">Explore registry <ArrowUpRight size={17}/></Link><Link href="/login" className="hero-secondary">Open workspace <ArrowDownRight size={16}/></Link></div>
        <div className="hero-disclaimer"><ShieldCheck size={17}/> Traceable records · explicit review status · role-based access</div>
      </div>
      <div className="landing-visual" aria-label="Illustration of a property record with evidence milestones">
        <div className="visual-grid"/><div className="visual-head"><span>PROPERTY RECORD</span><b>AT · 001</b></div>
        <div className="visual-building"><div className="visual-tower one"/><div className="visual-tower two"/><div className="visual-base"/></div>
        <div className="visual-stamp"><ShieldCheck size={17}/><span>RECORD STATUS<small>Evidence history available</small></span></div>
        <div className="visual-proof"><div className="proof-line"><i/><i/><i/></div><div><strong>Versioned evidence</strong><small>History stays attached to the record</small></div><FileCheck2 size={19}/></div>
        <span className="visual-caption">MUMBAI · COMMERCIAL PROPERTY</span>
      </div>
    </section>

    <div className="landing-strip"><span>CONNECTED RECORD LAYERS</span><div><Fingerprint size={17}/> PROPERTY</div><div><Landmark size={17}/> PLACEMENT</div><div><Activity size={17}/> DISTRIBUTION</div></div>

    <section id="platform" className="landing-section">
      <span className="section-kicker">A SHARED RECORD, CLEAR RESPONSIBILITIES</span>
      <div className="section-head"><h2>From evidence to<br/>auditable activity.</h2><p>Bring property evidence, review history, placement events, and distribution commitments into one navigable record. Each layer has a defined role and a visible source.</p></div>
      <div className="feature-grid">
        <Feature icon={FileCheck2} label="PROPERTY REGISTRY" index="01" title="Evidence with context" text="Organize versioned documents, preserve prior commitments, and record reviewer decisions."/>
        <Feature icon={Layers3} label="PLACEMENT WORKFLOW" index="02" title="Activity in sequence" text="Follow registrations, invitations, applications, and allotments as separate events."/>
        <Feature icon={SearchCheck} label="DISTRIBUTION RECORDS" index="03" title="Proof you can inspect" text="Verify a receipt against a Merkle root and see exactly what that proof does and does not establish."/>
      </div>
    </section>

    <section className="landing-intelligence"><div><span className="section-kicker">RESEARCH ASSISTANT</span><h2>Understand what<br/>the record says.</h2><p>Summarize public registry facts, surface changes, and turn uncertainty into better questions for independent review.</p><Link href="/explore#Investor%20AI" className="hero-primary">Explore research tools <ArrowUpRight size={17}/></Link></div><div className="intelligence-card"><div className="intelligence-top"><span><Sparkles size={17}/> EVIDENCE BRIEFING</span><b>PUBLIC RECORDS</b></div><strong>What changed in the latest valuation?</strong><p>The newer version reports a changed area assumption. Review the source report and confirm the reviewer’s scope.</p><div className="intelligence-foot"><ShieldCheck size={15}/> Summaries link back to the underlying record</div></div></section>

    <section id="workspaces" className="landing-section role-section"><span className="section-kicker">ROLE-BASED WORKSPACES</span><div className="section-head"><h2>Purpose-built access.<br/>One shared record.</h2><p>Each account sees its assigned tasks. Sensitive evidence and privileged actions stay within the appropriate workspace.</p></div><div className="role-grid">{workspaces.map(({ title, detail, icon: Icon }, index) => <Role key={title} index={String(index + 1).padStart(2, "0")} title={title} detail={detail} icon={Icon}/>)}</div></section>

    <section className="landing-final"><div><span className="section-kicker">ASTITVA ESTATE</span><h2>Start with a clearer record.</h2><p>Explore the registry or sign in to your assigned workspace.</p></div><Link href="/explore" className="hero-primary">Open registry explorer <ArrowUpRight size={17}/></Link></section>
    <footer className="public-footer"><span>ASTITVA ESTATE · SOLANA PROPERTY WORKFLOW</span><span>Illustrative records are not title or investment claims. Hashes do not prove authenticity.</span></footer>
  </main>;
}

function Feature({ icon: Icon, label, index, title, text }: { icon: typeof Building2; label: string; index: string; title: string; text: string }) {
  return <article className="feature-card"><div className="feature-card-top"><span className="feature-icon"><Icon size={21}/></span><small>{index}</small></div><small className="feature-label">{label}</small><h3>{title}</h3><p>{text}</p></article>;
}

function Role({ icon: Icon, index, title, detail }: { icon: typeof Building2; index: string; title: string; detail: string }) {
  return <article className="role-card"><div><span className="role-card-icon"><Icon size={19}/></span><small>{index}</small></div><span className="role-card-title">{title}</span><p>{detail}</p><Link href="/login">Sign in to workspace <ArrowUpRight size={15}/></Link></article>;
}
