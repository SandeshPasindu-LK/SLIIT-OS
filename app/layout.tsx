"use client";

import { useState } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import { LayoutDashboard, GraduationCap, Briefcase, Dumbbell, Tent, Target, Menu, X } from "lucide-react";
import Link from "next/link";

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close menu when a link is clicked on mobile
  const closeMenu = () => setIsMobileMenuOpen(false);

  return (
    <html lang="en" className="dark">
      <head>
        <title>Monk Mode OS</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
      </head>
      <body className={`${inter.className} bg-neutral-950 text-neutral-200 min-h-screen flex overflow-x-hidden`}>
        
        {/* --- MOBILE HEADER --- */}
        <div className="lg:hidden bg-neutral-900 border-b border-neutral-800 p-4 flex justify-between items-center fixed top-0 w-full z-40">
          <div>
            <h1 className="text-lg font-black text-white tracking-tight uppercase leading-none">Monk Mode OS</h1>
            <p className="text-[8px] text-emerald-400 font-bold tracking-widest uppercase mt-0.5">Multi-Stack Active</p>
          </div>
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-neutral-400 hover:text-white transition-colors">
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* --- SIDEBAR --- */}
        {/* Overlay for mobile */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={closeMenu}></div>
        )}

        <aside className={`w-64 bg-neutral-900 border-r border-neutral-800 flex flex-col fixed h-full z-40 transition-transform duration-300 ease-in-out ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
          <div className="p-6 border-b border-neutral-800 hidden lg:block">
            <h1 className="text-xl font-black text-white tracking-tight uppercase">Monk Mode OS</h1>
            <p className="text-[10px] text-emerald-400 font-bold tracking-widest uppercase mt-1">Multi-Stack Active</p>
          </div>
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            <Link href="/" onClick={closeMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
              <LayoutDashboard className="w-5 h-5 text-indigo-400" /> Dashboard
            </Link>
            <Link href="/projects" onClick={closeMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
              <Briefcase className="w-5 h-5 text-purple-400" /> Projects & CRM
            </Link>
            <Link href="/education" onClick={closeMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
              <GraduationCap className="w-5 h-5 text-blue-400" /> Education
            </Link>
            <Link href="/money" onClick={closeMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
              <Target className="w-5 h-5 text-emerald-400" /> Finance
            </Link>
            <Link href="/fitness" onClick={closeMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
              <Dumbbell className="w-5 h-5 text-orange-400" /> Fitness Protocol
            </Link>
            <Link href="/hobby" onClick={closeMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
              <Tent className="w-5 h-5 text-yellow-400" /> Hobby & Leisure
            </Link>
          </nav>
        </aside>

        {/* --- MAIN CONTENT AREA --- */}
        <main className="flex-1 lg:ml-64 w-full max-w-[100vw] lg:max-w-none p-4 md:p-8 pt-24 lg:pt-8 overflow-x-hidden">
          {children}
        </main>

      </body>
    </html>
  );
}