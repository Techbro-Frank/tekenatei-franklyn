import { BookOpen, FileText, GraduationCap, Link2, Newspaper, PlayCircle, type LucideIcon } from "lucide-react";

export type ResourceKind = "article" | "video" | "course" | "book" | "document" | "link";
export type ResourceStatus = "want" | "active" | "done";

export interface Resource {
  id: string;
  spaceId: string | null;
  folderId: string | null;
  kind: ResourceKind;
  title: string;
  url: string | null;
  filePath: string | null;
  fileName: string | null;
  fileSize: number | null;
  fileUrl: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
  author: string | null;
  status: ResourceStatus;
  progress: number;
  notes: string | null;
  finishedAt: string | null;
  createdAt: string;
}

export interface LinkPreview {
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
  author: string | null;
  kind: ResourceKind;
}

export const kinds: Record<ResourceKind, { label: string; plural: string; Icon: LucideIcon; status: [string, string, string] }> = {
  article: { label: "Article", plural: "Articles", Icon: Newspaper, status: ["To read", "Reading", "Read"] },
  video: { label: "Video", plural: "Videos", Icon: PlayCircle, status: ["To watch", "Watching", "Watched"] },
  course: { label: "Course", plural: "Courses", Icon: GraduationCap, status: ["Not started", "In progress", "Completed"] },
  book: { label: "Book", plural: "Books", Icon: BookOpen, status: ["To read", "Reading", "Finished"] },
  document: { label: "Document", plural: "Documents", Icon: FileText, status: ["To read", "Reading", "Read"] },
  link: { label: "Link", plural: "Links", Icon: Link2, status: ["Saved", "In progress", "Done"] },
};

export const statusLabel = (r: Pick<Resource, "kind" | "status">) =>
  kinds[r.kind].status[r.status === "want" ? 0 : r.status === "active" ? 1 : 2];

/** Courses and books show a progress bar. */
export const tracksProgress = (k: ResourceKind) => k === "course" || k === "book";

export function youtubeId(url: string | null) {
  return url?.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/)?.[1] ?? null;
}
