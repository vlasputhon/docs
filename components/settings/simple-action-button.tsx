"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/app/(dashboard)/settings/actions";

export function SimpleActionButton({
  label,
  pendingLabel,
  action,
  variant = "outline",
}: {
  label: string;
  pendingLabel?: string;
  action: () => Promise<ActionState>;
  variant?: "outline" | "default" | "secondary";
}) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionState | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant={variant}
        size="sm"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await action()))}
      >
        {pending ? (pendingLabel ?? "Выполняется…") : label}
      </Button>
      {result?.error && <p className="text-destructive text-sm">{result.error}</p>}
      {result?.success && (
        <p className="text-success text-sm">
          {result.success}
          {result.data?.secret && (
            <code className="bg-muted text-foreground mt-1 block w-fit rounded-md px-2 py-1 font-mono text-xs">
              {result.data.secret}
            </code>
          )}
        </p>
      )}
    </div>
  );
}
