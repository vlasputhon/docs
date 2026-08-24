"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/**
 * Принимает уже отрендеренную иконку (ReactNode), а не ссылку на компонент —
 * функции/типы компонентов не сериализуются при передаче из Server
 * Component в Client Component через границу RSC.
 */
export function NavLink({
  href,
  label,
  icon,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
        active
          ? "bg-sidebar-accent text-white"
          : "text-sidebar-muted hover:bg-sidebar-accent hover:text-white",
      )}
    >
      <span
        className="flex size-5 shrink-0 items-center justify-center [&>svg]:size-5"
        aria-hidden="true"
      >
        {icon}
      </span>
      {label}
    </Link>
  );
}
