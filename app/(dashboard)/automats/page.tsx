import Link from "next/link";
import { Plus } from "lucide-react";
import { listMachines, type MachineFilter } from "@/lib/machines/service";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusFilterTabs } from "@/components/machines/status-filter-tabs";
import { SearchBox } from "@/components/machines/search-box";
import { MachineCard } from "@/components/machines/machine-card";
import { EmptyState } from "@/components/dashboard/states";
import { Button } from "@/components/ui/button";

const VALID_FILTERS: MachineFilter[] = ["all", "ok", "warning", "error", "unknown"];

export default async function AutomatsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status: rawStatus, q } = await searchParams;
  const status = (
    VALID_FILTERS.includes(rawStatus as MachineFilter) ? rawStatus : "all"
  ) as MachineFilter;

  const machines = await listMachines(status);
  const query = (q ?? "").trim().toLowerCase();
  const filtered = query
    ? machines.filter(
        (m) => m.name.toLowerCase().includes(query) || m.location.toLowerCase().includes(query),
      )
    : machines;

  return (
    <div>
      <PageHeader
        title="Аппараты Сухого тумана"
        actions={
          <Button asChild size="sm">
            <Link href="/automats/new">
              <Plus className="size-4" />
              Добавить
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <StatusFilterTabs value={status} />
        <SearchBox placeholder="Поиск по названию или адресу" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Аппараты не найдены"
          description="Измените фильтр или добавьте новый аппарат."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => (
            <MachineCard
              key={m.id}
              machine={{
                id: m.id,
                name: m.name,
                location: m.location,
                status: m.status,
                vendotekExternalId: m.vendotekTerminal?.externalId,
                lastSyncAt: m.vendotekTerminal?.lastSyncAt,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
