"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui";
import { CalendarIcon, CameraIcon, UserIcon } from "@/components/settings-form";

type UserValues = {
  name?: string;
  birthday?: string | null;
  avatar?: string | null;
};

export function UserFields({
  values = {},
  onCancel,
  showActive,
  active,
}: {
  values?: UserValues;
  onCancel?: () => void;
  showActive?: boolean;
  active?: boolean;
}) {
  const displayName = values.name || "User";
  const [fileName, setFileName] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <>
      <div className="mt-5 grid gap-6 border-t border-slate-100 pt-5 sm:grid-cols-[10.5rem_1fr]">
        <div className="flex flex-col items-center sm:border-r sm:border-slate-100 sm:pr-2">
          <label className="relative cursor-pointer">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={displayName}
                width={112}
                height={112}
                className="shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                style={{ width: 112, height: 112 }}
              />
            ) : (
              <Avatar name={displayName} avatar={values.avatar} size={112} />
            )}
            <span className="absolute bottom-1 right-1 flex size-8 items-center justify-center rounded-full bg-slate-800 text-white shadow-md">
              <CameraIcon />
            </span>
            <input
              name="avatar"
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                setFileName(file?.name ?? null);
                setPreviewUrl(file ? URL.createObjectURL(file) : null);
              }}
            />
          </label>
          <p className="mt-2 text-center text-[11px] leading-4 text-slate-400">
            PNG, JPG, GIF or WEBP
            <br />
            (up to 5 MB)
          </p>
          {fileName && <p className="mt-1 max-w-full truncate text-center text-[11px] text-slate-600">{fileName}</p>}
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Name</span>
            <span className="relative block">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                <UserIcon />
              </span>
              <input
                name="name"
                className="input bg-white pl-10!"
                defaultValue={values.name}
                placeholder="Unique sign-in name"
                required
              />
            </span>
            <span className="mt-1 block text-xs text-slate-500">Must be unique. Used to sign in.</span>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Birthday</span>
            <span className="relative block">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                <CalendarIcon />
              </span>
              <input
                name="birthday"
                type="date"
                className="input bg-white pl-10!"
                defaultValue={values.birthday ?? ""}
              />
            </span>
          </label>
          {showActive && (
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
              <input type="checkbox" name="active" className="size-3.5 accent-slate-700" defaultChecked={active} />
              Account active (can sign in)
            </label>
          )}
        </div>
      </div>
      {onCancel && (
        <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save changes
          </button>
        </div>
      )}
    </>
  );
}
