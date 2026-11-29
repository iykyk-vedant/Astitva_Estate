import type { Metadata } from "next";
import "./styles.css";
import "./refinement.css";
import "./public.css";
import "./workflows.css";
import "./platform.css";

export const metadata: Metadata = {
  title: "Astitva Estate | Property records and workflows",
  description: "Coordinate property evidence, independent review, placement activity, and distribution records in one role-based workspace.",
  icons: { icon: "/astitva-estate-logo.png", apple: "/astitva-estate-logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
