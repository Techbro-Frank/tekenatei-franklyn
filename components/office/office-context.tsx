"use client";

import * as React from "react";
import type { OfficeUser } from "@/lib/api";

export interface OfficeContextValue {
  user: OfficeUser;
  unread: number;
  setUnread: (n: number) => void;
  signOut: () => Promise<void>;
}

export const OfficeContext = React.createContext<OfficeContextValue | null>(null);

export function useOffice() {
  const ctx = React.useContext(OfficeContext);
  if (!ctx) throw new Error("useOffice must be used inside The Office");
  return ctx;
}
