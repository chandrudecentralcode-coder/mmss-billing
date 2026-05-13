import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Providers from "@/components/layout/Providers";
import SidebarWrapper from "@/components/layout/SidebarWrapper";
import MainWrapper from "@/components/layout/MainWrapper";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MMSS Billing Software",
  description: "Murugan Super Store — Billing & Inventory Management",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full flex bg-slate-900 text-slate-100">
        <Providers>
          <SidebarWrapper />
          <main className="flex-1 overflow-auto p-6"><MainWrapper>{children}</MainWrapper></main>
        </Providers>
      </body>
    </html>
  );
}
