import * as React from "react";
import { iconFor } from "@/lib/spaces";

/** A space's icon from its key. */
export function SpaceGlyph({ icon, className }: { icon: string; className?: string }) {
  return React.createElement(iconFor(icon), { className });
}
