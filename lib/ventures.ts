import { ClipboardList, Hammer, Lightbulb, Rocket, type LucideIcon } from "lucide-react";

export type Stage = "idea" | "planning" | "building" | "launched";
export type Kind = "group" | "company" | "product" | "brand";

export interface Venture {
  id: string;
  parentId: string | null;
  name: string;
  nameTbd: boolean;
  kind: Kind;
  tagline: string | null;
  description: string | null;
  status: Stage;
  color: string;
  icon: string;
  services: string[];
  spaceId: string | null;
  position: number;
}

export const stages: { id: Stage; label: string; Icon: LucideIcon }[] = [
  { id: "idea", label: "Idea", Icon: Lightbulb },
  { id: "planning", label: "Planning", Icon: ClipboardList },
  { id: "building", label: "Building", Icon: Hammer },
  { id: "launched", label: "Launched", Icon: Rocket },
];
export const stageIndex = (s: Stage) => stages.findIndex((x) => x.id === s);

export const kindLabel: Record<Kind, string> = { group: "Group", company: "Company", product: "Product", brand: "Brand" };
