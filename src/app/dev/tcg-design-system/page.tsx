import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TcgDesignSystemShowcase } from "@/features/tcg/components/showcase/tcg-design-system-showcase";

export const metadata: Metadata = {
  title: "TCG Design System (dev)",
  robots: { index: false, follow: false },
};

/**
 * P30.1-E1 isolated visual showcase.
 * Available in development only — production returns 404.
 */
export default function TcgDesignSystemDevPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <TcgDesignSystemShowcase />;
}
