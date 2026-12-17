// File: src/components/confirm-button.tsx
"use client";

import { useFormStatus } from "react-dom";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { buttonBase, buttonVariants } from "./ui";

/**
 * Submit button for small one-click forms (approve, suspend, delete...).
 * Pass `confirmText` to ask before submitting.
 */
export function SubmitButton({
  confirmText,
  variant = "secondary",
  size = "sm",
  className,
  children,
  ...props
}: ComponentProps<"button"> & { confirmText?: string; variant?: keyof typeof buttonVariants; size?: "sm" | "md" }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || props.disabled}
      onClick={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
      className={cn(buttonBase, buttonVariants[variant], size === "sm" ? "h-8 px-3.5 text-xs" : "h-10 px-5 text-sm", className)}
      {...props}
    >
      {pending ? "Working…" : children}
    </button>
  );
}