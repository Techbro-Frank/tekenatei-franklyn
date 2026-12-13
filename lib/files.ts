import { api, ApiError } from "./api";

export type FileKind = "image" | "document";

/** Shrinks big photos before upload (max 1600px, WebP), so they load fast. */
async function compressImage(file: File): Promise<File> {
  if (file.type === "image/gif" || file.size < 300 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

/**
 * Uploads a file to the private file store: the API hands out a one-time
 * signed link and the browser sends the file straight to it.
 * Returns the stored path (saved with the item).
 */
export async function uploadFile(input: File, kind: FileKind): Promise<{ path: string; name: string; size: number }> {
  const file = kind === "image" ? await compressImage(input) : input;
  const { uploadUrl, path, headers } = await api<{ uploadUrl: string; path: string; headers: Record<string, string> }>("/files/upload", {
    method: "POST",
    json: { kind, name: file.name || "pasted-image", type: file.type, size: file.size },
  });
  let res: Response;
  try {
    res = await fetch(uploadUrl, { method: "PUT", body: file, headers });
  } catch {
    throw new ApiError(0, "The upload failed. Check your connection and try again.");
  }
  if (!res.ok) throw new ApiError(res.status, "The upload failed. Please try again.");
  return { path, name: input.name || "pasted-image", size: file.size };
}

export const formatBytes = (n: number) =>
  n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
