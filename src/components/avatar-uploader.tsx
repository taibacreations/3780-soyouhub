// File: src/components/avatar-uploader.tsx
"use client";

import { useRef, useState, useTransition } from "react";
import { Camera, Trash2 } from "lucide-react";
import { removeAvatarAction, uploadAvatarAction } from "@/app/actions/account";
import { Avatar } from "./avatar";
import { buttonBase, buttonVariants } from "./ui";
import { cn } from "@/lib/utils";

const SIZE = 256;

/** Reads an image file, crops it to a centred square and returns a 256x256 WebP data URL. */
async function resizeToSquare(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("This file couldn't be read as an image."));
      el.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;

    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser couldn't process this image.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);

    const webp = canvas.toDataURL("image/webp", 0.85);
    // Older Safari can't make WebP and falls back to PNG; use JPEG then to keep it small
    return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function AvatarUploader({ name, src }: { name: string; src: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  async function onFile(file: File | undefined) {
    if (!file) return;
    setMessage(null);
    if (!file.type.startsWith("image/")) {
      setMessage({ tone: "error", text: "Please choose an image file (JPG, PNG or WebP)." });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setMessage({ tone: "error", text: "That file is over 15 MB. Please choose a smaller photo." });
      return;
    }
    try {
      const dataUrl = await resizeToSquare(file);
      setPreview(dataUrl);
      startTransition(async () => {
        const res = await uploadAvatarAction(dataUrl);
        setMessage(res.error ? { tone: "error", text: res.error } : { tone: "success", text: res.success ?? "Saved." });
        if (res.error) setPreview(null);
      });
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Couldn't use this image." });
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function remove() {
    setMessage(null);
    startTransition(async () => {
      const res = await removeAvatarAction();
      setPreview(null);
      setMessage(res.error ? { tone: "error", text: res.error } : { tone: "success", text: res.success ?? "Removed." });
    });
  }

  const shown = preview ?? src;

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="group relative w-fit rounded-full"
        aria-label="Change profile photo"
        disabled={pending}
      >
        <Avatar name={name} src={shown} size="xl" className={cn(pending && "opacity-60")} />
        <span className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full border-[3px] border-white bg-ink text-white transition-colors group-hover:bg-brand">
          <Camera className="size-3.5" />
        </span>
      </button>

      <div className="space-y-3">
        <p className="text-sm text-muted">A square photo works best. JPG, PNG or WebP.</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={pending}
            className={cn(buttonBase, buttonVariants.dark, "h-10 px-5 text-sm")}
          >
            {pending ? "Saving…" : shown ? "Change photo" : "Upload photo"}
          </button>
          {shown && (
            <button type="button" onClick={remove} disabled={pending} className={cn(buttonBase, buttonVariants.ghost, "h-10 gap-1.5 px-4 text-sm")}>
              <Trash2 className="size-4" /> Remove
            </button>
          )}
        </div>
        {message && (
          <p role={message.tone === "error" ? "alert" : "status"} className={cn("text-sm font-medium", message.tone === "error" ? "text-brand" : "text-emerald-700")}>
            {message.text}
          </p>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
    </div>
  );
}