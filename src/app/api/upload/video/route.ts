import { createWriteStream } from "node:fs";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import { getCurrentUser } from "@/lib/auth";
import { VIDEO_EXTS, ensureDir, newFileName } from "@/lib/uploads";

export async function PUT(request: Request) {
  if (!(await getCurrentUser())) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const originalName = decodeURIComponent(request.headers.get("x-filename") || "");
  const ext = path.extname(originalName).toLowerCase();
  if (!VIDEO_EXTS.includes(ext)) {
    return Response.json({ error: `Video must be one of: ${VIDEO_EXTS.join(", ")}` }, { status: 400 });
  }
  if (!request.body) return Response.json({ error: "No file received." }, { status: 400 });

  const dir = await ensureDir("videos");
  const name = newFileName(originalName);
  const full = path.join(dir, name);

  try {
    await pipeline(Readable.fromWeb(request.body as unknown as WebReadableStream), createWriteStream(full));
  } catch {
    await unlink(full).catch(() => {});
    return Response.json({ error: "Upload failed." }, { status: 400 });
  }

  return Response.json({ path: `videos/${name}` });
}
