import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Control Center",
    template: "%s · Control Center",
  },
  description: "FRAGIX super-admin operational control center.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
