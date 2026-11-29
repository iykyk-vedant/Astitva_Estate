import type { Metadata } from "next";
import "./styles.css";
import "./refinement.css";
import "./public.css";
import "./workflows.css";

export const metadata: Metadata = {
  title: "Astitva Estate | Property evidence on Solana",
  description: "Fictional Indian commercial-property registry demonstration with investor evidence briefing and receipt verification.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
