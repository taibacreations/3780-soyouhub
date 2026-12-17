// File: src/components/search-bar.tsx
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { CustomSelect } from "./custom-select";
import { cn } from "@/lib/utils";

type Filter = {
  name: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
};

/**
 * Live search for list pages: the list below updates while you type,
 * without reloading the page. The search is kept in the URL (?q=...).
 */
export function SearchBar({
  basePath,
  q: initialQ,
  placeholder,
  filter,
}: {
  basePath: string;
  q: string;
  placeholder: string;
  filter?: Filter;
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialQ);
  const [filterValue, setFilterValue] = useState(filter?.value ?? "");
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function apply(nextQ: string, nextFilter: string) {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (filter && nextFilter) params.set(filter.name, nextFilter);
    const url = params.size ? `${basePath}?${params}` : basePath;
    // A transition keeps the current list on screen until the new results arrive
    startTransition(() => router.replace(url, { scroll: false }));
  }

  function onType(value: string) {
    setQ(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => apply(value, filterValue), 250);
  }

  function clear() {
    if (timer.current) clearTimeout(timer.current);
    setQ("");
    setFilterValue("");
    apply("", "");
  }

  const active = q !== "" || filterValue !== "";

  return (
    <form
      role="search"
      className="mb-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center"
      onSubmit={(e) => {
        e.preventDefault();
        if (timer.current) clearTimeout(timer.current);
        apply(q, filterValue);
      }}
    >
      <label className="relative flex w-full items-center sm:max-w-sm">
        <span className="sr-only">Search</span>
        {pending ? (
          <Loader2
            aria-hidden
            className="pointer-events-none absolute left-4 size-[18px] animate-spin text-brand"
          />
        ) : (
          <Search
            aria-hidden
            className="pointer-events-none absolute left-4 size-[18px] text-muted"
          />
        )}
        <input
          type="search"
          value={q}
          onChange={(e) => onType(e.target.value)}
          placeholder={placeholder}
          className="h-12 w-full rounded-full border border-line bg-white pr-4 pl-11 text-[15px] text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)] placeholder:text-muted/70 transition focus:border-ink focus:ring-4 focus:ring-black/5 focus:outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
      </label>

      {filter && (
        <CustomSelect
          variant="pill"
          ariaLabel={filter.label}
          value={filterValue}
          options={filter.options}
          className="w-full sm:w-52"
          onChange={(v) => {
            setFilterValue(v);
            if (timer.current) clearTimeout(timer.current);
            apply(q, v);
          }}
        />
      )}

      {active && (
        <button
          type="button"
          onClick={clear}
          className={cn(
            "inline-flex h-12 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold text-muted transition-colors hover:bg-black/5 hover:text-ink",
          )}
        >
          <X className="size-4" /> Clear
        </button>
      )}
    </form>
  );
}