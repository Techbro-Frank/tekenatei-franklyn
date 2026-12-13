"use client";

import { usePathname } from "next/navigation";

/** Renders the public site's chrome (navbar, footer) everywhere except The Office. */
export function PublicOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname?.startsWith("/office") ? null : children;
}
