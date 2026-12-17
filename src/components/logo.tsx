// File: src/components/logo.tsx
import { cn } from "@/lib/utils";

/** SOYOUHUB wordmark: the first "O" is the red record dot from the brand logo. */
export function Logo({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span
      className={cn(
        "font-display inline-flex items-center text-xl tracking-tight",
        tone === "light" ? "text-white" : "text-ink",
        className,
      )}
      aria-label="SoYou Hub"
    >
      S
      <span aria-hidden className="mx-[0.04em] inline-flex size-[0.82em] items-center justify-center rounded-full border-[0.16em] border-brand">
        <span className="size-[0.26em] rounded-full bg-brand" />
      </span>
      YOUHUB
    </span>
  );
}