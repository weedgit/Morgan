"use client";

import { useRef, useState, useTransition, type FormEvent, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Alert } from "./ui";
import { useToast } from "./toast";

export type ActionState = { error?: string; ok?: string } | void | null;

export function ActionForm({
  action,
  children,
  className,
  id,
  resetOnSuccess = false,
  onSuccess,
}: {
  action: (formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  id?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (result: { ok?: string }) => void;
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
      if (result?.ok) {
        toast.success(result.ok);
        onSuccess?.(result);
        if (resetOnSuccess) formRef.current?.reset();
        setState(null);
      } else if (result?.error) {
        toast.error(result.error);
        setState(result);
      } else {
        setState(result ?? null);
      }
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
}: {
  message?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
