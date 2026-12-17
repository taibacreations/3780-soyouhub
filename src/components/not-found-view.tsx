// File: src/components/not-found-view.tsx
import Link from "next/link";
import { buttonBase, buttonVariants } from "./ui";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

/** "4◉4" — the zero is the SoYou Hub record dot. */
function BigCode({ dark }: { dark: boolean }) {
  return (
    <p aria-label="404" className={cn("font-display flex items-center justify-center text-[7rem] leading-none sm:text-[10rem]", dark ? "text-white" : "text-ink")}>
      <span aria-hidden>4</span>
      <span aria-hidden className="mx-2 inline-flex size-[0.72em] items-center justify-center rounded-full border-[0.13em] border-brand sm:mx-3">
        <span className="size-[0.24em] rounded-full bg-brand" />
      </span>
      <span aria-hidden>4</span>
    </p>
  );
}

/**
 * 404 screen. `inShell` is used inside the portal (sidebar stays visible);
 * otherwise it's a full black page for unknown addresses.
 */
export function NotFoundView({
  homeHref = "/",
  homeLabel = "Go to my dashboard",
  inShell = false,
}: {
  homeHref?: string;
  homeLabel?: string;
  inShell?: boolean;
}) {
  if (inShell) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="w-full max-w-xl rounded-3xl border border-line bg-white px-6 py-14 text-center sm:px-12">
          <BigCode dark={false} />
          <h1 className="font-display mt-6 text-3xl text-ink sm:text-4xl">This page isn&apos;t here</h1>
          <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-muted">
            The link may be wrong, the item may have been removed, or you don&apos;t have access to it.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            <Link href={homeHref} className={cn(buttonBase, buttonVariants.primary, "h-11 px-6 text-sm")}>
              {homeLabel}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-ink px-6 py-8 text-white">
      <div aria-hidden className="pointer-events-none absolute -right-28 -bottom-28 flex size-[260px] items-center justify-center rounded-full border-[36px] border-brand opacity-90 sm:-right-40 sm:-bottom-40 sm:size-[520px] sm:border-[70px]">
        <div className="size-[56px] rounded-full bg-brand sm:size-[110px]" />
      </div>

      <Link href="/" className="relative w-fit">
        <Logo className="text-xl sm:text-2xl" />
      </Link>

      <div className="relative flex flex-1 flex-col items-center justify-center py-16 text-center">
        <BigCode dark />
        <h1 className="font-display mt-6 text-4xl uppercase sm:text-5xl">Off air</h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-white/65">
          This page doesn&apos;t exist or has moved. Let&apos;s get you back to the studio.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={homeHref} className={cn(buttonBase, buttonVariants.primary, "h-12 px-7 text-[15px]")}>
            {homeLabel}
          </Link>
          <Link href="/login" className={cn(buttonBase, "h-12 border border-white/25 px-7 text-[15px] text-white hover:border-white")}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}