import React from "react";
import Link from "next/link";
import { ZeroDayNetShieldLogo } from "@/components/ZeroDayNetShieldLogo";

export function Navbar() {
  return (
    <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="focus:outline-none">
          <ZeroDayNetShieldLogo />
        </Link>

        <div className="flex items-center gap-4 text-xs sm:text-sm font-semibold text-slate-600">
          <Link href="/" className="hover:text-slate-950 transition">
            취약 패턴 검색
          </Link>
          <span className="hidden sm:inline-block rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
            ZeroDayNet
          </span>
        </div>
      </div>
    </nav>
  );
}