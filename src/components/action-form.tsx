// File: src/components/action-form.tsx
"use client";

import { createContext, startTransition, use, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { ActionState } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { buttonBase, buttonVariants } from "./ui";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

const FormStateContext = createContext<ActionState>({});

/**
 * Form wrapper for Server Actions that return ActionState.
 * Shows a general error / success message and passes field errors to <Field>.
 * Keeps typed values when validation fails (no automatic form reset).
 */
export function ActionForm({
  action,
  children,
  submitLabel = "Save",
  pendingLabel = "Saving…",
  className,
  resetOnSuccess = false,
  submitClassName,
  footer,
  submitVariant = "primary",
  sectioned = false,
}: {
  action: Action;
  children: ReactNode;
  submitLabel?: string;
  pendingLabel?: string;
  className?: string;
  resetOnSuccess?: boolean;
  submitClassName?: string;
  footer?: ReactNode;
  submitVariant?: "primary" | "dark" | "secondary";
  /** Form made of <FormSection> blocks: buttons get their own footer row. */
  sectioned?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.success) formRef.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className={cn(sectioned ? "space-y-0" : "space-y-5", className)}
      noValidate
    >
      <FormStateContext value={state}>{children}</FormStateContext>

      {state.error && (
        <p role="alert" className={cn(sectioned && "mb-4", "rounded-2xl bg-blush px-4 py-3 text-sm font-medium text-brand-dark")}>
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className={cn(sectioned && "mb-4", "rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800")}>
          {state.success}
        </p>
      )}

      <div className={cn("flex flex-wrap items-center gap-3", sectioned && "border-t border-line pt-6")}>
        <button
          type="submit"
          disabled={pending}
          className={cn(buttonBase, buttonVariants[submitVariant], "h-11 px-6 text-sm", submitClassName)}
        >
          {pending ? pendingLabel : submitLabel}
        </button>
        {footer}
      </div>
    </form>
  );
}

/** Label + input + error message for one field. */
export function Field({
  name,
  label,
  hint,
  children,
  className,
}: {
  name: string;
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  const state = use(FormStateContext);
  const errors = state.fieldErrors?.[name];
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={name} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      {errors?.length ? (
        <p className="text-[13px] font-medium text-brand">{errors[0]}</p>
      ) : hint ? (
        <p className="text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}