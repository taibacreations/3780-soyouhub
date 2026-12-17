// File: src/app/host/[...missing]/page.tsx
import { NotFoundView } from "@/components/not-found-view";

export const metadata = { title: "Page not found", robots: { index: false } };

// Unknown addresses inside this section show the in-portal 404 (sidebar stays visible)
export default function MissingPage() {
  return <NotFoundView inShell homeHref="/host" homeLabel="Back to my dashboard" />;
}