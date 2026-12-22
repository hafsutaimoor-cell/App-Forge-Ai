import type { Metadata } from "next";
import { Toaster } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: "AppForge AI - Build, Test & Release Android Apps",
  description: "Cloud-based SaaS platform that builds, diagnoses, tests and prepares Android applications for store submission.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
