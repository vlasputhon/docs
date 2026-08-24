"use client";

import { useActionState, useRef } from "react";
import { importVendotekCsvAction, type ActionState } from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionState = {};

export function VendotekCsvImportForm() {
  const [state, formAction, pending] = useActionState(importVendotekCsvAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={(formData) => {
        formAction(formData);
        formRef.current?.reset();
      }}
      className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="vendotek-csv-file">Файл отчёта TDO/TDU (*.csv)</Label>
        <Input id="vendotek-csv-file" name="file" type="file" accept=".csv" required className="sm:w-72" />
      </div>

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Импорт…" : "Загрузить"}
      </Button>

      {state.error && <p className="text-sm text-destructive sm:basis-full">{state.error}</p>}
      {state.success && <p className="text-sm text-success sm:basis-full">{state.success}</p>}
    </form>
  );
}
