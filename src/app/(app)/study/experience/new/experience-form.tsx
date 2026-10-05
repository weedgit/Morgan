"use client";

import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert, Field } from "@/components/ui";

type Result = { error?: string; id?: number } | void | null;

const fieldClass = "input h-9! py-0! text-sm! leading-[34px]!";

const chevron =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%2364748b' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 8l4 4 4-4'/%3E%3C/svg%3E\")";

function uploadVideo(file: File, onProgress: (pct: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", "/api/upload/video");
    xhr.setRequestHeader("x-filename", encodeURIComponent(file.name));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText);
        if (xhr.status === 200 && body.path) resolve(body.path);
        else reject(new Error(body.error || "Upload failed."));
      } catch {
        reject(new Error("Upload failed."));
      }
    };
    xhr.onerror = () => reject(new Error("Upload failed. Check the connection."));
    xhr.send(file);
  });
}

export function ExperienceForm({
  kinds,
  action,
  onSuccess,
  showCancel,
  onCancel,
}: {
  kinds: { id: number; name: string }[];
  action: (formData: FormData) => Promise<Result>;
  onSuccess?: (id: number) => void;
  showCancel?: boolean;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = pending || progress !== null;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);

    const file = fd.get("video");
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose a video file.");
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      setError("Video must be 500 MB or smaller.");
      return;
    }
    try {
      setProgress(0);
      const path = await uploadVideo(file, setProgress);
      fd.set("videoPath", path);
    } catch (err) {
      setError((err as Error).message);
      setProgress(null);
      return;
    }
    setProgress(null);
    fd.delete("video");

    startTransition(async () => {
      const result = await action(fd);
      if (result?.error) setError(result.error);
      else if (result?.id) {
        if (onSuccess) onSuccess(result.id);
        else router.push(`/study/experience?play=${result.id}`);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      <fieldset disabled={busy} className="space-y-4">
        <Field label="Kind">
          <select
            name="kindId"
            className={`${fieldClass} appearance-none! bg-size-[14px] bg-position-[right_0.6rem_center] bg-no-repeat pr-8!`}
            style={{ backgroundImage: chevron }}
            required
            defaultValue=""
          >
            <option value="" disabled>
              Select a kind…
            </option>
            {kinds.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Title">
          <input name="title" className={fieldClass} required />
        </Field>
        <Field label="Video file" hint="MP4, WEBM, OGG, MOV or M4V, up to 500 MB. MP4 plays best in browsers.">
          <div className="flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-1.5">
            <span className="btn btn-secondary btn-sm pointer-events-none h-7! shrink-0 px-2.5! py-0!">Choose file</span>
            <span className={`min-w-0 flex-1 truncate text-sm ${fileName ? "text-slate-800" : "text-slate-400"}`}>
              {fileName ?? "No file chosen"}
            </span>
            <input
              name="video"
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={(e: ChangeEvent<HTMLInputElement>) => setFileName(e.target.files?.[0]?.name ?? null)}
            />
          </div>
        </Field>

        {progress !== null && (
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>Uploading video…</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full bg-brand transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="mt-2 flex justify-end gap-2 border-t border-slate-200 pt-4">
          {showCancel && onCancel && (
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {progress !== null ? "Uploading…" : pending ? "Saving…" : "Publish"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
