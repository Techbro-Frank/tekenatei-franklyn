"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Opens an item named in the address (?open=<id>), e.g. from search. Runs once
 * the page's items have loaded (and again whenever they change), and removes
 * the parameter once the item is open. `open` returns false if it couldn't
 * open the item yet.
 */
export function useOpenParam(items: unknown, open: (id: string) => boolean) {
  const id = useSearchParams().get("open");
  const router = useRouter();
  const pathname = usePathname();
  const openRef = React.useRef(open);
  React.useEffect(() => {
    openRef.current = open;
  });
  React.useEffect(() => {
    if (!items || !id) return;
    if (openRef.current(id)) router.replace(pathname, { scroll: false });
  }, [items, id, pathname, router]);
}
