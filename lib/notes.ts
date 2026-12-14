export interface NoteSummary {
  id: string;
  spaceId: string | null;
  folderId: string | null;
  title: string;
  preview: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Note extends Omit<NoteSummary, "preview"> {
  content: string;
  text: string;
}

export const noteTitle = (n: { title: string }) => n.title.trim() || "Untitled";

export const whenEdited = (iso: string) => {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (d.toDateString() === new Date().toDateString()) return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() && { year: "numeric" }) });
};
