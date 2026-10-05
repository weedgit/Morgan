"use client";

import Link from "next/link";
import { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

function NavLinkLabel({ active, children }: { active: boolean; children: ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span
      className={
        "block min-w-[7rem] px-7 py-3 text-center text-sm whitespace-nowrap transition " +
        (active ? "bg-brand text-white" : "text-white hover:bg-white/10") +
        (pending ? " opacity-80" : "")
      }
    >
      {children}
    </span>
  );
}

export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
  return (
    <Link href={href} prefetch={true} className="block">
      <NavLinkLabel active={active}>{children}</NavLinkLabel>
    </Link>
  );
}
