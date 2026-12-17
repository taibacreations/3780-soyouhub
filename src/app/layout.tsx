// File: src/app/layout.tsx
import type { Metadata } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/dm-sans/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SoYou Hub Portal",
    template: "%s | SoYou Hub",
  },
  description: "Live commerce portal for SoYou Hub brands, hosts and team.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full font-sans text-[15px]">{children}</body>
    </html>
  );
}