"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  createMachine,
  updateMachine,
  archiveMachine,
  restoreMachine,
} from "@/lib/machines/service";
import { createMachineSchema } from "@/lib/validation/machine";

export interface MachineFormState {
  error?: string;
}

export async function createMachineAction(
  _prevState: MachineFormState,
  formData: FormData,
): Promise<MachineFormState> {
  const parsed = createMachineSchema.safeParse({
    name: formData.get("name"),
    location: formData.get("location"),
    serialNumber: formData.get("serialNumber"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Некорректные данные" };
  }

  const machine = await createMachine({
    name: parsed.data.name,
    location: parsed.data.location,
    serialNumber: parsed.data.serialNumber || undefined,
  });

  revalidatePath("/automats");
  redirect(`/automats/${machine.id}`);
}

export async function updateMachineAction(
  id: string,
  formData: FormData,
): Promise<MachineFormState> {
  const parsed = createMachineSchema.partial().safeParse({
    name: formData.get("name") || undefined,
    location: formData.get("location") || undefined,
    serialNumber: formData.get("serialNumber") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Некорректные данные" };
  }

  await updateMachine(id, parsed.data);
  revalidatePath(`/automats/${id}`);
  revalidatePath("/automats");
  return {};
}

export async function archiveMachineAction(id: string) {
  await archiveMachine(id);
  revalidatePath("/automats");
  revalidatePath(`/automats/${id}`);
  redirect("/automats");
}

export async function restoreMachineAction(id: string) {
  await restoreMachine(id);
  revalidatePath("/automats");
  revalidatePath(`/automats/${id}`);
}
