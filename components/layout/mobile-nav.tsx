"use client";

import { useState } from "react";
import Link from "next/link";
import { Droplets, Menu, LogOut, MoreHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { BOTTOM_NAV_ITEMS, NAV_ITEMS } from "./nav-items";
import { NavLink } from "./nav-link";
import { logoutAction } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";

export function MobileTopBar({ ownerName }: { ownerName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="border-border bg-card sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            aria-label="Открыть меню"
            className="text-foreground hover:bg-muted -ml-2 flex size-11 items-center justify-center rounded-lg"
          >
            <Menu className="size-6" />
          </button>
        </SheetTrigger>
        <SheetContent side="left">
          <div className="flex items-center gap-2.5 pt-1 pb-6">
            <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
              <Droplets className="size-5" />
            </div>
            <div>
              <p className="text-sm leading-tight font-semibold">СУХОЙ ТУМАН</p>
              <p className="text-sidebar-muted text-xs leading-tight">Аналитика</p>
            </div>
          </div>

          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                icon={<item.icon />}
                onNavigate={() => setOpen(false)}
              />
            ))}
          </nav>

          <div className="border-sidebar-border mt-auto border-t pt-3">
            <div className="flex items-center justify-between rounded-lg px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{ownerName}</p>
                <p className="text-sidebar-muted text-xs">Владелец</p>
              </div>
              <form action={logoutAction}>
                <button
                  type="submit"
                  aria-label="Выйти"
                  className="text-sidebar-muted hover:bg-sidebar-accent flex size-9 items-center justify-center rounded-md hover:text-white"
                >
                  <LogOut className="size-4" />
                </button>
              </form>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold">СУХОЙ ТУМАН</span>
      </div>

      <div className="size-11" aria-hidden="true" />
    </header>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = pathname.startsWith("/telegram") || pathname.startsWith("/settings");

  return (
    <nav
      className="border-border bg-card fixed inset-x-0 bottom-0 z-30 flex h-16 items-stretch border-t pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label="Основная навигация"
    >
      {BOTTOM_NAV_ITEMS.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
              moreActive ? "text-primary" : "text-muted-foreground",
            )}
          >
            <MoreHorizontal className="size-5" aria-hidden="true" />
            Ещё
          </button>
        </SheetTrigger>
        <SheetContent side="right">
          <p className="text-sidebar-muted pt-1 pb-4 text-sm font-semibold">Ещё</p>
          <nav className="flex flex-col gap-1">
            {[NAV_ITEMS[4], NAV_ITEMS[5]].map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                icon={<item.icon />}
                onNavigate={() => setMoreOpen(false)}
              />
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
