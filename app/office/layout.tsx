import type { Metadata } from "next";
import { OfficeShell } from "@/components/office/office-shell";

export const metadata: Metadata = {
  title: "The Office",
  robots: { index: false, follow: false },
};

export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  return <OfficeShell>{children}</OfficeShell>;
}
