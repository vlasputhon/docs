import { Droplets, LogOut } from "lucide-react";
import { NAV_ITEMS } from "./nav-items";
import { NavLink } from "./nav-link";
import { logoutAction } from "@/lib/auth/actions";

export function Sidebar({ ownerName }: { ownerName: string }) {
  return (
    <aside className="bg-sidebar text-sidebar-foreground hidden w-64 shrink-0 flex-col md:flex">
      <div className="flex items-center gap-2.5 px-5 py-6">
        <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
          <Droplets className="size-5" />
        </div>
        <div>
          <p className="text-sm leading-tight font-semibold">СУХОЙ ТУМАН</p>
          <p className="text-sidebar-muted text-xs leading-tight">Аналитика</p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} href={item.href} label={item.label} icon={<item.icon />} />
        ))}
      </nav>

      <div className="border-sidebar-border border-t p-3">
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
    </aside>
  );
}
