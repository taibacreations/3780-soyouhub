// File: src/components/ui.tsx
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CustomSelect } from "./custom-select";

// ---------- Buttons (pill shaped, like soyouhub.com) ----------
type Variant = "primary" | "secondary" | "danger" | "ghost" | "dark";
export const buttonVariants: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark shadow-[0_6px_16px_-6px_rgba(255,0,51,0.55)]",
  dark: "bg-ink text-white hover:bg-graphite",
  secondary: "border border-line bg-white text-ink hover:border-ink",
  danger: "border border-brand/30 bg-white text-brand hover:bg-blush",
  ghost: "text-graphite hover:bg-black/5",
};
export const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";
const sizes = { sm: "h-8 px-3.5 text-xs", md: "h-10 px-5 text-sm", lg: "h-12 px-6 text-[15px]" };

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: keyof typeof sizes }) {
  return <button className={cn(buttonBase, buttonVariants[variant], sizes[size], className)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: keyof typeof sizes }) {
  return <Link className={cn(buttonBase, buttonVariants[variant], sizes[size], className)} {...props} />;
}

// ---------- Inputs ----------
const inputBase =
  "block w-full rounded-xl border border-transparent bg-canvas px-4 text-[15px] text-ink placeholder:text-muted/60 transition hover:border-line focus:border-ink focus:bg-white focus:outline-none focus-visible:outline-none focus:ring-4 focus:ring-black/5 disabled:cursor-not-allowed disabled:text-muted aria-[invalid=true]:border-brand aria-[invalid=true]:bg-blush/40";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputBase, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(inputBase, "min-h-28 py-3", className)} {...props} />;
}

/** Form dropdown (custom, not the browser's native select). */
export function Select(props: ComponentProps<typeof CustomSelect>) {
  return <CustomSelect variant="field" {...props} />;
}

export function Checkbox({ label, ...props }: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-transparent bg-canvas px-3.5 py-3 text-sm font-medium text-graphite transition hover:border-line has-[:checked]:border-ink has-[:checked]:bg-white">
      <input type="checkbox" className="size-4 accent-brand" {...props} />
      <span className="min-w-0 truncate">{label}</span>
    </label>
  );
}

// ---------- Surfaces ----------
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-3xl border border-line bg-white p-6", className)} {...props} />;
}

export function CardTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold tracking-tight text-ink">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-8">
      {back && (
        <Link href={back.href} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <span aria-hidden>←</span> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[2.1rem] text-ink sm:text-[2.6rem]">{title}</h1>
          {description && <div className="mt-2 text-[15px] text-muted">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  onPage = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Set when the empty state sits directly on the grey page (not inside a card). */
  onPage?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-2xl px-6 text-center",
        onPage ? "rounded-3xl border border-line bg-white py-14" : "bg-canvas py-8",
      )}
    >
      <span aria-hidden className={cn("mb-3 flex size-10 items-center justify-center rounded-full", onPage ? "bg-blush" : "bg-white")}>
        <span className="size-2.5 rounded-full bg-brand" />
      </span>
      <p className="font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-xs text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** A row of key numbers inside one panel. Set `highlight` on the number that needs action. */
export function StatStrip({ items }: { items: { label: string; value: ReactNode; hint?: string; highlight?: boolean }[] }) {
  return (
    <div className="@container">
      <div className="grid grid-cols-2 overflow-hidden rounded-3xl border border-line bg-white @2xl:grid-cols-4">
        {items.map((s, i) => (
          <div
            key={s.label}
            className={cn(
              "min-w-0 p-4 sm:p-6",
              i % 2 === 1 && "border-l border-line",
              i >= 2 && "border-t border-line @2xl:border-t-0",
              i === 2 && "@2xl:border-l",
            )}
          >
            <p className="truncate text-sm font-medium text-muted">{s.label}</p>
            <p className={cn("font-display mt-2 text-3xl sm:text-4xl", s.highlight ? "text-brand" : "text-ink")}>{s.value}</p>
            {s.hint && <p className="mt-1.5 text-xs text-muted">{s.hint}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Badges ----------
const badgeTones = {
  green: "bg-emerald-50 text-emerald-700",
  yellow: "bg-amber-50 text-amber-700",
  red: "bg-blush text-brand",
  gray: "bg-canvas text-muted",
  blue: "bg-sky-50 text-sky-700",
  dark: "bg-ink text-white",
} as const;

export function Badge({ tone = "gray", children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", badgeTones[tone])}>
      {children}
    </span>
  );
}

const statusTone: Record<string, keyof typeof badgeTones> = {
  ACTIVE: "green",
  CONNECTED: "green",
  PENDING: "yellow",
  NOT_CONNECTED: "gray",
  INACTIVE: "gray",
  DISCONNECTED: "gray",
  SUSPENDED: "red",
  REJECTED: "red",
  ERROR: "red",
};

export function StatusBadge({ status }: { status: string }) {
  const label = status
    .toLowerCase()
    .split("_")
    .map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
  const tone = statusTone[status] ?? "gray";
  return (
    <Badge tone={tone}>
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          tone === "green" && "bg-emerald-500",
          tone === "yellow" && "bg-amber-500",
          tone === "red" && "bg-brand",
          tone === "gray" && "bg-muted/60",
        )}
      />
      {label}
    </Badge>
  );
}

// ---------- Tables ----------
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-line bg-white">
      <table className="min-w-full text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th className={cn("border-b border-line px-5 py-3.5 text-left text-[13px] font-medium whitespace-nowrap text-muted", className)}>
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-5 py-4 align-middle text-graphite", className)}>{children}</td>;
}

export function Alert({ tone = "info", children }: { tone?: "info" | "success" | "error" | "warning"; children: ReactNode }) {
  const tones = {
    info: "bg-ink text-white",
    success: "bg-emerald-50 text-emerald-800",
    error: "bg-blush text-brand-dark",
    warning: "bg-amber-50 text-amber-800",
  };
  return <div className={cn("rounded-2xl px-4 py-3 text-sm leading-relaxed", tones[tone])}>{children}</div>;
}

export function Spinner() {
  return <div className="size-7 animate-spin rounded-full border-[3px] border-line border-t-brand" />;
}

export function PageLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner />
    </div>
  );
}

/** One block of a long form: title + help text on the left, fields on the right (stacks on narrow widths). */
export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="@container border-b border-line py-7 first-of-type:pt-0 last-of-type:border-b-0">
      <div className="grid gap-5 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @3xl:gap-10">
        <div>
          <h3 className="text-base font-bold text-ink">{title}</h3>
          {description && <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>}
        </div>
        <div className="min-w-0 space-y-5">{children}</div>
      </div>
    </section>
  );
}