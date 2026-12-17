// File: src/app/dashboard/not-found.tsx
import { NotFoundView } from "@/components/not-found-view";

// Shown inside the portal layout, so the sidebar stays and the right section stays highlighted
export default function NotFound() {
  return <NotFoundView inShell homeHref="/dashboard" homeLabel="Back to my dashboard" />;
}