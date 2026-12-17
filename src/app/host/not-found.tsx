// File: src/app/host/not-found.tsx
import { NotFoundView } from "@/components/not-found-view";

// Shown inside the portal layout, so the sidebar stays and the right section stays highlighted
export default function NotFound() {
  return <NotFoundView inShell homeHref="/host" homeLabel="Back to my dashboard" />;
}