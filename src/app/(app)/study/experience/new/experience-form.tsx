"use client";

import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert, Field } from "@/components/ui";

type Result = { error?: string; id?: number; ids?: number[] } | void | null;

const fieldClass = "input h-9! py-0! text-sm! leading-[34px]!";
const maxBytes = 500 * 1024 * 1024;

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

function fileTitleStem(file: File): string {
  const stem = file.name.replace(/\.[^.]+$/, "").trim();
  return stem || "Video";
}

function titleForFile(file: File, fileCount: number, titleField: string): string {
  const stem = fileTitleStem(file);
  if (fileCount === 1) return titleField.trim() || stem;
  const prefix = titleField.trim();
  return prefix ? `${prefix} – ${stem}` : stem;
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
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadLabel, setUploadLabel] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = pending || progress !== null;
  const multi = fileNames.length > 1;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const titleField = String(fd.get("title") || "").trim();

    const input = form.elements.namedItem("video") as HTMLInputElement | null;
    const files = Array.from(input?.files ?? []).filter((f) => f.size > 0);
    if (files.length === 0) {
      setError("Choose at least one video file.");
      return;
    }
    if (files.length === 1 && !titleField) {
      setError("Title is required.");
      return;
    }
    for (const file of files) {
      if (file.size > maxBytes) {
        setError(`“${file.name}” is larger than 500 MB.`);
        return;
      }
    }

    const paths: string[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadLabel(`Uploading ${i + 1} of ${files.length}…`);
        setProgress(0);
        const path = await uploadVideo(file, (pct) => {
          const overall = Math.round(((i + pct / 100) / files.length) * 100);
          setProgress(overall);
        });
        paths.push(path);
      }
    } catch (err) {
      setError((err as Error).message);
      setProgress(null);
      setUploadLabel(null);
      return;
    }
    setProgress(null);
    setUploadLabel(null);

    const saveFd = new FormData();
    saveFd.set("kindId", String(fd.get("kindId") || ""));
    for (let i = 0; i < files.length; i++) {
      saveFd.append("videoPath", paths[i]);
      saveFd.append("title", titleForFile(files[i], files.length, titleField));
    }

    startTransition(async () => {
      const result = await action(saveFd);
      if (result?.error) setError(result.error);
      else if (result?.id) {
        if (onSuccess) onSuccess(result.id);
        else router.push(`/study/experience?play=${result.id}`);
      }
    });
  }

  const fileSummary =
    fileNames.length === 0
      ? "No files chosen"
      : fileNames.length === 1
        ? fileNames[0]
        : `${fileNames.length} files selected`;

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
        <Field
          label={multi ? "Title prefix (optional)" : "Title"}
          hint={
            multi
              ? "Leave empty to use each file name. With a prefix, titles become “Prefix – filename”."
              : undefined
          }
        >
          <input name="title" className={fieldClass} required={!multi} />
        </Field>
        <Field
          label="Video files"
          hint="Select one or more videos. MP4, WEBM, OGG, MOV or M4V, up to 500 MB each. MP4 plays best in browsers."
        >
          <div className="flex min-h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-1.5 py-1">
            <label className="btn btn-secondary btn-sm h-7! shrink-0 cursor-pointer px-2.5! py-0!">
              Choose files
              <input
                name="video"
                type="file"
                accept="video/*"
                multiple
                className="sr-only"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  const names = Array.from(e.target.files ?? []).map((f) => f.name);
                  setFileNames(names);
                }}
              />
            </label>
            <span className={`min-w-0 flex-1 text-sm ${fileNames.length ? "text-slate-800" : "text-slate-400"}`}>
              {fileSummary}
            </span>
          </div>
          {fileNames.length > 1 && (
            <ul className="mt-2 max-h-28 space-y-0.5 overflow-y-auto text-xs text-slate-600">
              {fileNames.map((name, i) => (
                <li key={`${i}-${name}`} className="truncate" title={name}>{name}</li>
              ))}
            </ul>
          )}
        </Field>

        {progress !== null && (
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>{uploadLabel ?? "Uploading…"}</span>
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
            {progress !== null
              ? "Uploading…"
              : pending
                ? "Saving…"
                : fileNames.length > 1
                  ? `Publish ${fileNames.length} videos`
                  : "Publish"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
