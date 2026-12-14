import { notFound } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Admin ist in Produktion nicht konfiguriert (kein Auth/DB).
 * Statt Fixture-Moderationsdaten gibt es dort 404; Tests/Dev behalten die Demo.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
