"use client";

import { useRef, useState, useTransition, type FormEvent, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Alert } from "./ui";
import { useToast } from "./toast";

export type ActionState = { error?: string; ok?: string; redirectTo?: string } | void | null;

export function ActionForm({
  action,
  children,
  className,
  id,
  resetOnSuccess = false,
  refreshOnSuccess = false,
  onSuccess,
}: {
  action: (formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  id?: string;
  resetOnSuccess?: boolean;
  /** Refetch the current route after a successful action (use on modals over server-rendered lists). */
  refreshOnSuccess?: boolean;
  onSuccess?: (result: { ok?: string; redirectTo?: string }, formData: FormData) => void;
}) {
  const [state, setState] = useState<{ error?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const toast = useToast();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(async () => {
      const result = await action(fd);
      if (result?.error) {
        toast.error(result.error);
        setState(result);
        return;
      }
      if (result?.ok) toast.success(result.ok);
      onSuccess?.(result ?? {}, fd);
      if (resetOnSuccess) formRef.current?.reset();
      setState(null);
      // Production client navigations (router.refresh / router.push) fetch the new
      // page and then fail to paint it, so a new To Do stays hidden until later.
      if (result?.redirectTo) window.location.assign(result.redirectTo);
      else if (refreshOnSuccess) window.location.reload();
    });
  }

  return (
    <form ref={formRef} id={id} onSubmit={onSubmit} className={className}>
      <fieldset disabled={pending} className="contents">
        {state?.error && (
          <div className="mb-4">
            <Alert tone="error">{state.error}</Alert>
          </div>
        )}
        {children}
      </fieldset>
    </form>
  );
}

export function AutoSubmitSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}

export function AutoSubmitDate(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      type="date"
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    />
  );
}

export function AutoSubmitMonth(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      type="month"
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    />
  );
}

export function ConfirmButton({
  message = "Are you sure?",
  children,
  className = "btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50",
  onConfirm,
}: {
  message?: string;
  children: ReactNode;
  className?: string;
  onConfirm?: () => void;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) {
          e.preventDefault();
          return;
        }
        if (onConfirm) window.setTimeout(onConfirm, 0);
      }}
    >
      {children}
    </button>
  );
}
