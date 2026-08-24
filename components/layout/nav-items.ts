import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Boxes, BarChart3, Droplets, Send, Settings } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Главная", icon: LayoutDashboard },
  { href: "/automats", label: "Автоматы", icon: Boxes },
  { href: "/analytics", label: "Аналитика", icon: BarChart3 },
  { href: "/liquids", label: "Жидкости", icon: Droplets },
  { href: "/telegram", label: "Telegram", icon: Send },
  { href: "/settings", label: "Настройки", icon: Settings },
];

export const BOTTOM_NAV_ITEMS: NavItem[] = NAV_ITEMS.slice(0, 4);
