import { createWriteStream } from "node:fs";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import { getCurrentUser } from "@/lib/auth";
import { MAX_VIDEO_BYTES, VIDEO_EXTS, ensureDir, newFileName } from "@/lib/uploads";

export async function PUT(request: Request) {
  if (!(await getCurrentUser())) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const originalName = decodeURIComponent(request.headers.get("x-filename") || "");
  const ext = path.extname(originalName).toLowerCase();
  if (!VIDEO_EXTS.includes(ext)) {
    return Response.json({ error: `Video must be one of: ${VIDEO_EXTS.join(", ")}` }, { status: 400 });
  }
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_VIDEO_BYTES) return Response.json({ error: "Video must be 500 MB or smaller." }, { status: 413 });
  if (!request.body) return Response.json({ error: "No file received." }, { status: 400 });

  const dir = await ensureDir("videos");
  const name = newFileName(originalName);
  const full = path.join(dir, name);

  let bytes = 0;
  const limiter = new Transform({
    transform(chunk, _enc, cb) {
      bytes += chunk.length;
      if (bytes > MAX_VIDEO_BYTES) cb(new Error("too large"));
      else cb(null, chunk);
    },
  });

  try {
    await pipeline(Readable.fromWeb(request.body as unknown as WebReadableStream), limiter, createWriteStream(full));
  } catch {
    await unlink(full).catch(() => {});
    return Response.json({ error: bytes > MAX_VIDEO_BYTES ? "Video must be 500 MB or smaller." : "Upload failed." }, { status: 400 });
  }

  return Response.json({ path: `videos/${name}` });
}
