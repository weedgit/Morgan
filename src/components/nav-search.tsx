"use client";

import { FormEvent, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const inputClassName =
  "h-9 w-36 rounded-sm border border-neutral-700 bg-neutral-900 px-3 text-sm text-white placeholder:text-neutral-500 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand sm:w-52";

export function NavSearchFallback() {
  return (
    <form className="flex items-stretch py-2 sm:pl-2" aria-hidden>
      <label className="sr-only" htmlFor="nav-search-fallback">
        Search content
      </label>
      <input
        id="nav-search-fallback"
        type="search"
        name="q"
        placeholder="Search…"
        className={inputClassName}
        autoComplete="off"
        disabled
        tabIndex={-1}
      />
    </form>
  );
}

function isEnglishStudyPath(pathname: string) {
  return pathname === "/study/english" || pathname.startsWith("/study/english/");
}

export function NavSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onEnglish = isEnglishStudyPath(pathname);
  const urlQuery = onEnglish || pathname === "/search" ? searchParams.get("q") ?? "" : "";
  const [q, setQ] = useState(urlQuery);

  useEffect(() => {
    setQ(urlQuery);
  }, [urlQuery]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    if (onEnglish) {
      const params = new URLSearchParams(searchParams.toString());
      if (trimmed.length >= 2) params.set("q", trimmed);
      else params.delete("q");
      params.delete("page");
      const query = params.toString();
      router.push(query ? `/study/english?${query}` : "/study/english");
      return;
    }
    if (trimmed.length < 2) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex items-stretch py-2 sm:pl-2">
      <label className="sr-only" htmlFor="nav-search">
        Search content
      </label>
      <input
        id="nav-search"
        type="search"
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search…"
        className={inputClassName}
        autoComplete="off"
      />
    </form>
  );
}
