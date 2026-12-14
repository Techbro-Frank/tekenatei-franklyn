import type { ResourceKind, ResourceStatus } from "./library";
import type { TaskStatus } from "./tasks";

export interface Milestone {
  id: string;
  goalId: string;
  title: string;
  done: boolean;
  doneAt: string | null;
  position: number;
}

export interface Goal {
  id: string;
  year: number;
  title: string;
  description: string | null;
  spaceId: string | null;
  priority: "high" | "medium" | "low";
  status: "active" | "achieved" | "dropped";
  progress: number;
  /** True when progress is set by hand (nothing linked). */
  manual: boolean;
  targetDate: string | null;
  achievedAt: string | null;
  milestones: Milestone[];
  tasks: { id: string; title: string; status: TaskStatus; repeat: string; startAt: string | null; kind: string }[];
  resources: { id: string; title: string; kind: ResourceKind; status: ResourceStatus; progress: number }[];
}

export const priorityMeta = {
  high: { label: "High priority", color: "#e5566f" },
  medium: { label: "Medium priority", color: "#d4a537" },
  low: { label: "Low priority", color: "#7a8aa3" },
};

/** In December, plan the coming year by default. */
export const defaultYear = () => {
  const now = new Date();
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
};
