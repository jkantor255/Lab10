"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function NavLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const active =
    href === "/"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
  const current = pathname === href ? "page" : active ? "location" : undefined;

  return (
    <Link
      href={href}
      aria-current={current}
      className={active ? "navigationLinkActive" : undefined}
    >
      {children}
    </Link>
  );
}
