// File: src/components/custom-select.tsx
"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectOption = { value: string; label: string; hint?: string };

/**
 * Branded dropdown that replaces the browser's native <select>.
 * Works inside normal forms: the chosen value is sent through a hidden input named `name`.
 */
export function CustomSelect({
  options,
  name,
  id,
  defaultValue,
  value: controlledValue,
  onChange,
  ariaLabel,
  variant = "field",
  className,
}: {
  options: SelectOption[];
  name?: string;
  id?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  ariaLabel?: string;
  /** "field": grey form input. "pill": white rounded filter on list pages. */
  variant?: "field" | "pill";
  className?: string;
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue ?? options[0]?.value ?? "");
  const value = controlledValue ?? uncontrolled;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options[selectedIndex];

  // Close when clicking outside
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Keep the highlighted option in view
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function openList() {
    setActive(selectedIndex);
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    if (controlledValue === undefined) setUncontrolled(option.value);
    onChange?.(option.value);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        id={id}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={cn(
          "flex w-full items-center justify-between gap-3 text-left transition focus:outline-none focus-visible:outline-none",
          variant === "field"
            ? "h-12 rounded-xl border border-transparent bg-canvas px-4 text-[15px] text-ink hover:border-line"
            : "h-12 rounded-full border border-line bg-white pr-4 pl-5 text-sm font-semibold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
          open ? "border-ink bg-white ring-4 ring-black/5" : "focus-visible:border-ink focus-visible:ring-4 focus-visible:ring-black/5",
        )}
      >
        <span className="truncate">{selected?.label ?? "Select"}</span>
        <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-ink transition-transform duration-200", open && "rotate-180")} />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-activedescendant={`${listId}-${active}`}
          className="absolute top-[calc(100%+6px)] right-0 left-0 z-40 max-h-72 min-w-44 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.25)]"
        >
          {options.map((o, i) => {
            const isSelected = o.value === value;
            return (
              <li
                key={o.value || "__empty"}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm",
                  i === active ? "bg-canvas" : "",
                  isSelected ? "font-semibold text-ink" : "text-graphite",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate">{o.label}</span>
                  {o.hint && <span className="block truncate text-xs font-normal text-muted">{o.hint}</span>}
                </span>
                {isSelected && <Check aria-hidden className="size-4 shrink-0 text-brand" strokeWidth={2.6} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}