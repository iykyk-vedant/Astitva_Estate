import Link from "next/link";
import { ArrowUpRight, FileCheck2, LockKeyhole, ShieldCheck } from "lucide-react";
import BrandLogo from "../brand-logo";
import { authConfigured } from "../../lib/auth/supabase";
import { signIn } from "./actions";

const messages: Record<string, string> = {
  setup: "Sign-in is not configured. Add the Supabase URL and publishable key to .env.local.",
  credentials: "The email or password was not accepted.",
  role: "This account does not have access to the requested workspace. Ask an administrator to assign its role.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const query = await searchParams;
  const configured = authConfigured();
  return <main className="auth-page">
    <header className="auth-top">
      <Link href="/" className="public-brand" aria-label="Astitva Estate home"><BrandLogo/></Link>
      <Link href="/explore" className="quiet-link">Registry explorer <ArrowUpRight size={14}/></Link>
    </header>
    <div className="auth-grid">
      <section className="auth-intro">
        <span className="section-kicker">SECURE WORKSPACE ACCESS</span>
        <h1>One record.<br/><em>Defined roles.</em></h1>
        <p>Sign in to the workspace assigned to your account. Your role determines which records and actions are available.</p>
        <div className="auth-assurance"><ShieldCheck size={21}/><div><b>Access is managed by your administrator</b><span>Signing in does not grant a role or authorize a blockchain transaction.</span></div></div>
        <div className="auth-assurance"><FileCheck2 size={21}/><div><b>Evidence keeps its history</b><span>Uploaded files stay private while authorized reviewers work with them.</span></div></div>
      </section>
      <section className="auth-card">
        <div className="auth-lock"><LockKeyhole size={20}/></div>
        <span className="section-kicker">ACCOUNT SIGN-IN</span><h2>Welcome back</h2><p>Use the credentials for your assigned workspace.</p>
        {query.error && <div className="form-error" role="alert">{messages[query.error] ?? "Sign-in failed. Please try again."}</div>}
        {!configured && <div className="form-error" role="status">Authentication needs a Supabase project. The public registry explorer is available meanwhile.</div>}
        <form action={signIn}>
          <input type="hidden" name="next" value={query.next?.startsWith("/dashboard/") ? query.next : ""}/>
          <label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="username" required placeholder="name@company.com"/>
          <label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Enter your password"/>
          <button className="auth-submit" type="submit" disabled={!configured}>Continue to workspace <ArrowUpRight size={15}/></button>
        </form>
        <p className="auth-footnote">Workspace sign-in is separate from Solana wallet connection. Only use approved illustrative records in this environment.</p>
      </section>
    </div>
    <footer className="public-footer"><span>ASTITVA ESTATE · SECURE WORKSPACE</span><span>Access is role-based and auditable</span></footer>
  </main>;
}
