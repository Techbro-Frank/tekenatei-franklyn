import {
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Code2,
  Flag,
  Folder,
  Globe,
  GraduationCap,
  Heart,
  Landmark,
  Rocket,
  Server,
  Shield,
  Star,
  Users,
  type LucideIcon,
  Footprints,
  Sparkles,
  ShoppingBag,
  Laptop,
} from "lucide-react";
import type * as React from "react";

/** Must match SPACE_ICONS / SPACE_COLORS in backend/src/spaces/spaces.constants.ts. */
export const spaceIcons: Record<string, LucideIcon> = {
  folder: Folder,
  building: Building2,
  landmark: Landmark,
  shield: Shield,
  brain: Brain,
  briefcase: Briefcase,
  server: Server,
  code: Code2,
  book: BookOpen,
  graduation: GraduationCap,
  globe: Globe,
  rocket: Rocket,
  users: Users,
  flag: Flag,
  heart: Heart,
  star: Star,
  sparkles: Sparkles,
  footprints: Footprints,
  bag: ShoppingBag,
  laptop: Laptop,
};

/** Mid-tone colours that read well on both the light and dark themes. */
export const spaceColors: Record<string, string> = {
  blue: "#4f8cff",
  emerald: "#22b07d",
  amber: "#d4a537",
  rose: "#e5566f",
  violet: "#8b6cf0",
  cyan: "#1fb5c9",
  orange: "#ec7f37",
  slate: "#7a8aa3",
};

export interface Space {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  position: number;
  createdAt: string;
  updatedAt: string;
  folderCount?: number;
}

export interface Folder {
  id: string;
  spaceId: string;
  parentId: string | null;
  name: string;
  position: number;
  createdAt: string;
}

export const iconFor = (key: string) => spaceIcons[key] ?? Folder;

/** Sets --space for a subtree, so classes can use var(--space). */
export const spaceStyle = (color: string) => ({ "--space": spaceColors[color] ?? spaceColors.blue }) as React.CSSProperties;

/** Children of a folder (or of the space when parentId is null), in order. */
export const childrenOf = (folders: Folder[], parentId: string | null) =>
  folders.filter((f) => f.parentId === parentId).sort((a, b) => a.position - b.position || a.createdAt.localeCompare(b.createdAt));

/** The folder and every folder inside it. */
export function descendantIds(folders: Folder[], id: string) {
  const out = new Set([id]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const f of folders)
      if (f.parentId && out.has(f.parentId) && !out.has(f.id)) {
        out.add(f.id);
        grew = true;
      }
  }
  return out;
}

/** The path from the top of the space down to a folder. */
export function pathTo(folders: Folder[], id: string | null) {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const path: Folder[] = [];
  for (let at = id ? byId.get(id) : undefined; at; at = at.parentId ? byId.get(at.parentId) : undefined) path.unshift(at);
  return path;
}

/** Folders as an indented list for a <select>. */
export function folderOptions(folders: Folder[]) {
  const out: { id: string; label: string }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const f of childrenOf(folders, parent)) {
      out.push({ id: f.id, label: `${"\u00a0\u00a0\u00a0".repeat(depth)}${f.name}` });
      walk(f.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}
