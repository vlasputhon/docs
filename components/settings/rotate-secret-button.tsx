"use client";

import { useState, useTransition } from "react";
import { rotateControllerSecretAction, type ActionState } from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

export function RotateSecretButton({ controllerId }: { controllerId: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionState | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => setResult(await rotateControllerSecretAction(controllerId)))
        }
      >
        <RefreshCw className="size-3.5" />
        Ротация секрета
      </Button>
      {result?.data?.secret && (
        <code className="bg-muted text-foreground rounded-md px-2 py-1 font-mono text-xs">
          {result.data.secret}
        </code>
      )}
    </div>
  );
}
