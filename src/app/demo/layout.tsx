import { notFound } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Die Demo-Route ist in Produktion nicht erreichbar (PT-BMD-029).
 * Lokale Entwicklung und Tests behalten sie.
 */
export default function DemoLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
