// File: src/components/auth-shell.tsx
import type { ReactNode } from "react";
import { Logo } from "./logo";

type Copy = { lines: [string, string]; badge: string; text: string };

const COPY = {
  login: {
    lines: ["Every shop, host", "and live drop."],
    badge: "One portal.",
    text: "Sign in to manage brands, hosts and live sessions with SoYou Hub.",
  },
  register: { lines: ["Bring your", "brand to the"], badge: "live feed.", text: "Register your brand. Once our team approves you, your dashboard opens up." },
  invite: { lines: ["You're on", "the"], badge: "guest list.", text: "Set your name and password to join the SoYou Hub portal." },
  reset: { lines: ["Back in", "the studio in"], badge: "a minute.", text: "Reset your password and pick up where you left off." },
  pending: { lines: ["Almost", "ready to go"], badge: "live.", text: "A couple of quick steps and your portal is ready." },
} satisfies Record<string, Copy>;

export type AuthVariant = keyof typeof COPY;

function RecordRing({ className }: { className: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute flex items-center justify-center rounded-full border-brand ${className}`}>
      <div className="size-[22%] rounded-full bg-brand" />
    </div>
  );
}

/** Split-screen frame for sign-in pages: brand panel + form. */
export function AuthShell({ variant, children }: { variant: AuthVariant; children: ReactNode }) {
  const copy: Copy = COPY[variant];

  return (
    <div className="min-h-screen bg-canvas p-2.5 sm:p-4">
      <div className="mx-auto flex min-h-[calc(100vh-20px)] w-full max-w-[1440px] flex-col overflow-hidden rounded-[28px] bg-white sm:min-h-[calc(100vh-32px)] sm:rounded-[36px] lg:flex-row">
        {/* Brand panel */}
        <aside className="relative m-2 overflow-hidden rounded-[22px] bg-ink px-6 pt-6 pb-8 text-white sm:m-3 sm:rounded-[28px] sm:px-10 sm:pt-8 sm:pb-10 lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:px-12 lg:py-12">
          <RecordRing className="-right-20 -bottom-24 size-44 border-[24px] opacity-90 sm:-right-16 sm:-bottom-20 sm:size-72 sm:border-[36px] lg:-right-28 lg:-bottom-28 lg:size-[460px] lg:border-[60px]" />

          <div className="relative flex items-center justify-between">
            <Logo className="text-xl sm:text-2xl" />
            <span className="hidden rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-white/70 sm:inline-flex">Portal</span>
          </div>

          <div className="relative mt-10 max-w-[560px] lg:mt-0">
            <h2 className="font-display text-[2.1rem] uppercase sm:text-5xl xl:text-[4.1rem]">
              <span className="block">{copy.lines[0]}</span>
              <span className="block">{copy.lines[1]}</span>
            </h2>
            <span className="font-display mt-3 inline-block -rotate-2 rounded-2xl bg-brand px-4 py-1.5 text-[1.9rem] text-white uppercase shadow-[5px_5px_0_0_#ffffff] sm:mt-4 sm:px-5 sm:py-2 sm:text-5xl xl:text-[3.6rem]">
              {copy.badge}
            </span>
            <p className="mt-6 max-w-[80%] text-[15px] leading-relaxed text-white/65 sm:max-w-sm sm:mt-8 sm:text-base">{copy.text}</p>
          </div>

          <ul className="relative mt-8 hidden flex-wrap gap-2 lg:mt-0 lg:flex">
            {["Brands", "Creators", "Live shopping"].map((t) => (
              <li key={t} className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white/85">
                <span className="size-1.5 rounded-full bg-brand" />
                {t}
              </li>
            ))}
          </ul>
        </aside>

        {/* Form */}
        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10 sm:py-14">
          <div className="w-full max-w-[460px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

/** Title block used at the top of each sign-in page. */
export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-[2.4rem] text-ink sm:text-[2.8rem]">{title}</h1>
      {children && <div className="mt-3 text-[15px] leading-relaxed text-muted">{children}</div>}
    </div>
  );
}