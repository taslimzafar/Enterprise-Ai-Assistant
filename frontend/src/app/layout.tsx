import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

export const metadata: Metadata = {
  title: "Enterprise AI Assistant",
  description: "Agentic Knowledge & Workflow Assistant",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          {process.env.VERCEL && process.env.NEXT_PUBLIC_LOCAL_MODE === '1' && (
            <aside className="relative z-50 bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-950">
              Temporary demo · Use sample data only. Accounts and files may disappear when the server restarts.
            </aside>
          )}
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
