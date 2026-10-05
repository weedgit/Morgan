"use client";

import { Suspense, useEffect, useState, type MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { NavLink } from "@/components/nav-link";
import { NavSearch, NavSearchFallback } from "@/components/nav-search";

function navTargetPath(href: string) {
  return href.split("?")[0] || href;
}

export function AppNav({ admin }: { admin: boolean }) {
  const pathname = usePathname();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPending(false);
  }, [pathname]);

  function onNavClick(event: MouseEvent<HTMLElement>) {
    const anchor = (event.target as HTMLElement).closest("a");
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (!href || href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:")) return;
    if (navTargetPath(href) === navTargetPath(pathname)) return;
    setPending(true);
  }

  return (
    <>
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden bg-red-100 transition-opacity duration-200 ${pending ? "opacity-100" : "opacity-0"}`}
      >
        <div className={`nav-progress-indeterminate h-full w-1/3 bg-brand ${pending ? "" : "hidden"}`} />
      </div>
      <nav className="bg-neutral-950" onClickCapture={onNavClick}>
        <div className="grid grid-cols-1 items-stretch px-3 sm:grid-cols-[1fr_auto_1fr]">
          <div className="hidden sm:block" aria-hidden />
          <div className="flex flex-wrap items-stretch justify-center">
            <NavLink href="/">Home</NavLink>
            <NavLink href="/work">Work</NavLink>
            <NavLink href="/study/english">English</NavLink>
            <NavLink href="/study/experience">Video</NavLink>
            <NavLink href="/study/exams">Exams</NavLink>
            {admin && <NavLink href="/users">Teams</NavLink>}
          </div>
          <div className="flex items-stretch justify-center sm:justify-end">
            <Suspense fallback={<NavSearchFallback />}>
              <NavSearch />
            </Suspense>
          </div>
        </div>
      </nav>
    </>
  );
}
