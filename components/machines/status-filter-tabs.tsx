"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "Все" },
  { value: "ok", label: "Работают" },
  { value: "warning", label: "Предупреждение" },
  { value: "error", label: "Ошибка" },
  { value: "unknown", label: "Нет данных" },
];

export function StatusFilterTabs({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onSelect(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("status", next);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Фильтр по статусу">
      {FILTERS.map((f) => (
        <button
          key={f.value}
          type="button"
          role="tab"
          aria-selected={value === f.value}
          onClick={() => onSelect(f.value)}
          className={cn(
            "min-h-9 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
            value === f.value
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-muted",
          )}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}
