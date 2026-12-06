"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { defaultTheme, themeIds, themeStorageKey } from "@/lib/themes";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-theme"
      themes={themeIds}
      defaultTheme={defaultTheme}
      enableSystem={false}
      storageKey={themeStorageKey}
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
