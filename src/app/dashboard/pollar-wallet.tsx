"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { PollarClient, WalletInfo } from "@pollar/core";
import { PublicKey } from "@solana/web3.js";

type Role = "issuer" | "investor";
type WalletOption = { id: string; label: string };
type Transfer = { status: "success" | "pending" | "error"; hash?: string; message: string };

const apiKey = process.env.NEXT_PUBLIC_POLLAR_API_KEY?.trim() ?? "";

export function PollarWallet({ role }: { role: Role }) {
  const [client, setClient] = useState<PollarClient | null>(null);
  const [wallets, setWallets] = useState<WalletInfo[]>([]);
  const [options, setOptions] = useState<WalletOption[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Loading wallet options…");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("0.001");
  const [confirmed, setConfirmed] = useState(false);
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!apiKey) {
      setStatus("Add the Pollar publishable app key to enable wallet connection.");
      return;
    }
    let active = true;
    let unsubscribe: (() => void) | undefined;
    let pollar: PollarClient | undefined;
    void Promise.all([
      import("@pollar/core"),
      import("@pollar/solana-wallet-standard-adapter"),
    ]).then(async ([core, adapterPackage]) => {
      if (!active) return;
      pollar = new core.PollarClient({
        apiKey,
        walletAdapters: adapterPackage.solanaWalletStandardAdapters(),
      });
      setClient(pollar);
      const adapters = pollar.listWalletAdapters().filter((adapter) => adapter.chain === "SOLANA");
      const available = await Promise.all(adapters.map(async (adapter) => ({
        adapter,
        available: await pollar!.getWalletAdapter(adapter.id)?.isAvailable().catch(() => false) ?? false,
      })));
      if (!active) return;
      setOptions(available.filter((item) => item.available).map(({ adapter }) => ({ id: adapter.id, label: adapter.meta.label })));
      await pollar.ready();
      if (!active) return;
      unsubscribe = pollar.onAuthStateChange((auth) => {
        if (!active) return;
        const connected = auth.step === "authenticated";
        setWallets(connected ? pollar!.getWallets().filter((wallet) => wallet.chain === "SOLANA") : []);
        if (connected) setStatus("Wallet connected with Pollar.");
        else if (auth.step === "error") setStatus(auth.message);
        else if (auth.step === "idle") setStatus(available.some((item) => item.available) ? "Connect a Solana wallet to continue." : "No supported Solana wallet found. Install Phantom, Solflare, or Backpack.");
        else setStatus(auth.step.replaceAll("_", " "));
      });
    }).catch((error: unknown) => {
      if (active) setStatus(errorMessage(error));
    });
    return () => { active = false; unsubscribe?.(); };
  }, []);

  async function connect(provider: string) {
    if (!client) return;
    setBusy(true);
    setTransfer(null);
    try {
      await client.login({ provider });
      setWallets(client.getWallets().filter((wallet) => wallet.chain === "SOLANA"));
      setStatus("Wallet connected with Pollar.");
    } catch (error) { setStatus(errorMessage(error)); }
    finally { setBusy(false); }
  }

  async function disconnect() {
    if (!client) return;
    setBusy(true);
    try { await client.logout(); setWallets([]); setStatus("Wallet disconnected."); setTransfer(null); }
    catch (error) { setStatus(errorMessage(error)); }
    finally { setBusy(false); }
  }

  async function sendTestnetPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTransfer(null);
    if (!client || !wallets.length) return;
    if (!confirmed) { setStatus("Confirm the testnet payment details before requesting the wallet signature."); return; }
    let destination: string;
    try { destination = new PublicKey(recipient.trim()).toBase58(); }
    catch { setStatus("Enter a valid Solana recipient address."); return; }
    const match = /^(0|[1-9]\d*)(?:\.(\d{1,9}))?$/.exec(amount.trim());
    if (!match) { setStatus("Enter an amount with up to 9 decimal places."); return; }
    const lamports = BigInt(match[1]) * 1_000_000_000n + BigInt((match[2] ?? "").padEnd(9, "0") || "0");
    if (lamports < 1_000_000n || lamports > 10_000_000n) { setStatus("The testnet transfer limit is 0.001 to 0.01 SOL."); return; }
    if (destination === wallets[0].address) { setStatus("Choose a different recipient wallet address."); return; }
    setBusy(true);
    setStatus("Review and approve the transaction in your connected wallet.");
    try {
      const result = await client.sendPayment({ chain: "SOLANA", destination, amount: lamports.toString() });
      const message = result.status === "success" ? "Testnet transfer confirmed." : result.status === "pending" ? "Transfer submitted and still pending." : result.status === "error" ? result.message ?? result.details ?? "Transfer failed." : "Transaction needs an additional approval step.";
      setTransfer({ status: result.status === "success" || result.status === "pending" ? result.status : "error", hash: "hash" in result ? result.hash : undefined, message });
      setStatus(message);
      setConfirmed(false);
    } catch (error) { setTransfer({ status: "error", message: errorMessage(error) }); setStatus(errorMessage(error)); }
    finally { setBusy(false); }
  }

  const wallet = wallets[0];

  return <section className="role-action-panel" id="feature-pollar-wallet">
    <div className="role-action-header"><span aria-hidden="true">◎</span><div><h2>PollarPayments · Solana testnet</h2><p>Connect an external Solana wallet for the Pollar-powered testnet payment flow.</p></div></div>
    <p className="role-action-warning">Testnet tokens only. This flow is not an investment, sale, reservation, deposit, rent, or distribution, and it does not change any registry record. Your wallet shows the transaction and asks you to approve it.</p>
    {!apiKey ? <p className="role-action-empty">{status} Create a Pollar app, set its network to Testnet, then configure <code>NEXT_PUBLIC_POLLAR_API_KEY</code> locally and in Vercel.</p> : <>
      {wallet ? <div className="role-fact"><span>CONNECTED SOLANA WALLET</span><code>{wallet.address}</code></div> : <>
        <p className="role-action-hint" role="status">{status}</p>
        {options.length ? <div className="role-action-buttons">{options.map((option) => <button className="role-action-button" key={option.id} disabled={busy || !client} onClick={() => void connect(option.id)}>{busy ? "Connecting…" : `Connect ${option.label}`}</button>)}</div> : <p className="role-action-empty">{status}</p>}
      </>}
      {wallet && <button className="role-action-button secondary" disabled={busy} onClick={() => void disconnect()}>{busy ? "Working…" : "Disconnect wallet"}</button>}
      {role === "issuer" && wallet && <div className="role-action-buttons"><button className="role-action-button secondary" onClick={() => { void navigator.clipboard.writeText(wallet.address).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }).catch(() => setStatus("Copy was blocked by the browser. Select and copy the address above.")); }}>{copied ? "Address copied" : "Copy receiving address"}</button><p className="role-action-hint">Share this address with the investor for the testnet transfer. Do not use it for real funds.</p></div>}
      {role === "investor" && wallet && <form className="role-action-form" onSubmit={(event) => void sendTestnetPayment(event)}>
        <label className="role-action-field"><span>Issuer wallet address</span><input className="role-action-input" value={recipient} onChange={(event) => { setRecipient(event.target.value); setConfirmed(false); }} required placeholder="Paste the issuer’s connected wallet address" autoComplete="off"/></label>
        <label className="role-action-field"><span>Testnet amount · 0.001–0.01 SOL</span><input className="role-action-input" value={amount} onChange={(event) => { setAmount(event.target.value); setConfirmed(false); }} inputMode="decimal" required/></label>
        <label className="role-action-check"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)}/> I reviewed the recipient and amount and understand this is a testnet transfer.</label>
        <button className="role-action-button" disabled={busy || !confirmed}>{busy ? "Waiting for wallet…" : "Review testnet transfer"}</button>
      </form>}
      {transfer && <div className={`role-action-message ${transfer.status === "error" ? "role-action-error" : ""}`} role="status"><p>{transfer.message}</p>{transfer.hash && <p>Transaction ID: <code>{transfer.hash}</code>. Check it with the explorer for the Pollar app’s configured network.</p>}</div>}
      <p className="role-action-hint" role="status">{status}</p>
    </>}
  </section>;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Pollar could not complete the wallet action. Please try again.";
}
