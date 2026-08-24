"use client";

import { useState, useTransition } from "react";
import { updateMachineAction } from "@/app/(dashboard)/automats/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function MachineCommentForm({ machineId, initialComment }: { machineId: string; initialComment: string }) {
  const [comment, setComment] = useState(initialComment);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const formData = new FormData();
    formData.set("comment", comment);
    startTransition(async () => {
      await updateMachineAction(machineId, formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <Textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Например: 5 ароматов, установлен терминал Vendotek, стоит в ТЦ на 1 этаже…"
        rows={3}
      />
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {pending ? "Сохранение…" : "Сохранить комментарий"}
        </Button>
        {saved && <span className="text-sm text-success">Сохранено</span>}
      </div>
    </form>
  );
}
