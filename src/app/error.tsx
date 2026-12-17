// File: src/app/error.tsx
"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="max-w-md text-sm break-words text-muted [overflow-wrap:anywhere]">
        {process.env.NODE_ENV === "development" ? error.message : "Please try again. If it keeps happening, contact the SoYou Hub team."}
      </p>
      {error.digest && <p className="font-mono text-xs text-muted">Ref: {error.digest}</p>}
      <button onClick={reset} className="mt-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
        Try again
      </button>
    </div>
  );
}