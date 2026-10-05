import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

export const IMAGE_EXTS = [".png", ".jpg", ".jpeg", ".gif", ".webp"];
export const VIDEO_EXTS = [".mp4", ".webm", ".ogg", ".mov", ".m4v"];
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function newFileName(originalName: string) {
  return `${randomUUID()}${path.extname(originalName).toLowerCase()}`;
}

export async function ensureDir(subdir: string) {
  const dir = path.join(UPLOAD_ROOT, subdir);
  await mkdir(dir, { recursive: true });
  return dir;
}

// Returns a path relative to UPLOAD_ROOT using forward slashes, e.g. "avatars/abc.png".
export async function saveImage(file: File, subdir: string): Promise<string> {
  const ext = path.extname(file.name).toLowerCase();
  if (!IMAGE_EXTS.includes(ext)) throw new Error("Only PNG, JPG, GIF or WEBP images are allowed.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Image must be 5 MB or smaller.");
  const dir = await ensureDir(subdir);
  const name = newFileName(file.name);
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `${subdir}/${name}`;
}

export function resolveUpload(relPath: string): string | null {
  const full = path.resolve(UPLOAD_ROOT, relPath);
  if (!full.startsWith(UPLOAD_ROOT + path.sep)) return null;
  return full;
}

export async function deleteUpload(relPath: string | null | undefined) {
  if (!relPath) return;
  const full = resolveUpload(relPath);
  if (!full) return;
  await unlink(full).catch(() => {});
}