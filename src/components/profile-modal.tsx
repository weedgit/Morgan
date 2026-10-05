"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { changePassword, updateProfile } from "@/app/(app)/profile/actions";
import { logout } from "@/app/login/actions";
import { ActionForm } from "@/components/forms";
import { Modal } from "@/components/modal";
import { Avatar } from "@/components/ui";
import {
  CalendarIcon,
  CameraIcon,
  LockIcon,
  SectionHeading,
  SecretField,
  UserIcon,
} from "@/components/settings-form";

export type ProfileUser = {
  id: number;
  name: string;
  role: string;
  avatar: string | null;
  birthday: string | null;
};

export function ProfileMenuLink({ user }: { user: ProfileUser }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get("profile") === "1") setProfileOpen(true);
  }, [searchParams]);

  useEffect(() => {
    if (!menuOpen) return;

    function dismiss(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", dismiss);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", dismiss);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  function close() {
    setProfileOpen(false);
    if (searchParams.get("profile") === "1") {
      router.replace(pathname);
    }
  }

  function afterSave() {
    router.refresh();
  }

  const roleLabel = user.role === "ADMIN" ? "Admin" : "Member";

  return (
    <>
      <div ref={menuRef} className="relative">
        <button
          type="button"
          className="group flex items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-2 text-left transition hover:border-neutral-200 hover:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          onClick={() => setMenuOpen((current) => !current)}
          aria-label="Open account menu"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
        >
          <Avatar name={user.name} avatar={user.avatar} size={32} />
          <span className="hidden min-w-0 sm:block">
            <span className="block max-w-28 truncate text-sm font-semibold leading-tight text-neutral-900 group-hover:text-brand">
              {user.name}
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-wider text-neutral-400">
              {roleLabel}
            </span>
          </span>
          <svg
            className={`hidden size-3.5 text-neutral-400 transition-transform sm:block ${menuOpen ? "rotate-180" : ""}`}
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden
          >
            <path fillRule="evenodd" d="M5.22 7.22a.75.75 0 0 1 1.06 0L10 10.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
          </svg>
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-md border border-neutral-200 bg-white py-1.5 shadow-xl"
          >
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 hover:text-brand"
              onClick={() => {
                setMenuOpen(false);
                setProfileOpen(true);
              }}
            >
              <svg className="size-4 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6.75a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.1a7.5 7.5 0 0 1 15 0A17.9 17.9 0 0 1 12 21.75c-2.7 0-5.26-.59-7.5-1.65Z" />
              </svg>
              Profile
            </button>
            <div className="my-1 border-t border-neutral-100" />
            <form action={logout}>
              <button
                type="submit"
                role="menuitem"
                className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm font-medium text-neutral-700 transition hover:bg-red-50 hover:text-brand"
              >
                <svg className="size-4 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6A2.25 2.25 0 0 0 5.25 5.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3-3H9.75m9 0-3-3m3 3-3 3" />
                </svg>
                Sign out
              </button>
            </form>
          </div>
        )}
      </div>

      <Modal
        open={profileOpen}
        onClose={close}
        title="My profile"
        description="Update your avatar, birthday and password."
        variant="settings"
      >
        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <SectionHeading
              icon="user"
              title="Profile information"
              text="Manage your display name, birthday and profile image."
            />
            <ActionForm
              key={`profile-${user.avatar ?? "none"}-${user.birthday ?? ""}`}
              action={updateProfile}
              onSuccess={afterSave}
            >
              <ProfileFields user={user} onCancel={close} />
            </ActionForm>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <SectionHeading
              icon="lock"
              title="Change password"
              text="Use a password you do not use anywhere else."
            />
            <ActionForm action={changePassword} resetOnSuccess onSuccess={afterSave}>
              <div className="mt-5 space-y-4">
                <SecretField name="current" label="Current password" placeholder="Enter current password" autoComplete="current-password" />
                <SecretField
                  name="next"
                  label="New password"
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  hint="At least 4 characters."
                />
                <SecretField name="confirm" label="Confirm new password" placeholder="Confirm new password" autoComplete="new-password" />
                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button type="submit" className="btn btn-primary">
                    Change password
                  </button>
                </div>
              </div>
            </ActionForm>
          </section>
        </div>
      </Modal>
    </>
  );
}

function ProfileFields({ user, onCancel }: { user: ProfileUser; onCancel: () => void }) {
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
                alt={user.name}
                width={112}
                height={112}
                className="shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                style={{ width: 112, height: 112 }}
              />
            ) : (
              <Avatar name={user.name} avatar={user.avatar} size={112} />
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
              <input className="input bg-white! pl-10! text-slate-700 disabled:text-slate-700" value={user.name} disabled readOnly />
            </span>
            <span className="mt-1 block text-xs text-slate-500">Only the admin can change your name.</span>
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
                defaultValue={user.birthday ?? ""}
              />
            </span>
          </label>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          Save profile
        </button>
      </div>
    </>
  );
}

