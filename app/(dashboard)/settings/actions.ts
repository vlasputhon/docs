"use server";

import { revalidatePath } from "next/cache";
import { testVendotekConnection, syncVendotek } from "@/lib/vendotek/service";
import {
  createController,
  rotateControllerSecret,
  checkOfflineControllers,
} from "@/lib/iot/service";
import {
  createLiquid,
  createContainer,
  updateLiquid,
  updateContainer,
} from "@/lib/liquids/service";
import { setSetting } from "@/lib/settings/service";
import {
  systemSettingsSchema,
  createControllerSchema,
  createLiquidSchema,
  createContainerSchema,
} from "@/lib/validation/settings";

export interface ActionState {
  error?: string;
  success?: string;
  data?: Record<string, string>;
}

export async function testVendotekConnectionAction(): Promise<ActionState> {
  const result = await testVendotekConnection();
  revalidatePath("/settings");
  return result.ok ? { success: result.message } : { error: result.message };
}

export async function syncVendotekNowAction(): Promise<ActionState> {
  try {
    const result = await syncVendotek(30);
    revalidatePath("/settings");
    revalidatePath("/automats");
    revalidatePath("/");
    return {
      success: `Синхронизация завершена. Новых транзакций: ${result.newTransactions}, обновлено: ${result.updatedTransactions}, ошибок: ${result.errors}`,
    };
  } catch {
    return { error: "Не удалось синхронизировать данные Vendotek. Попробуйте позже." };
  }
}

export async function updateSystemSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = systemSettingsSchema.safeParse({
    sensorDebounceMs: formData.get("sensorDebounceMs"),
    controllerOfflineThresholdMs: formData.get("controllerOfflineThresholdMs"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await setSetting("sensorDebounceMs", String(parsed.data.sensorDebounceMs));
  await setSetting(
    "controllerOfflineThresholdMs",
    String(parsed.data.controllerOfflineThresholdMs),
  );
  revalidatePath("/settings");
  return { success: "Настройки сохранены" };
}

export async function createControllerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = createControllerSchema.safeParse({
    name: formData.get("name"),
    deviceId: formData.get("deviceId"),
    machineId: formData.get("machineId") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    const { secret } = await createController(parsed.data);
    revalidatePath("/settings");
    return { success: "Контроллер создан. Секрет показывается один раз:", data: { secret } };
  } catch {
    return { error: "Не удалось создать контроллер (возможно, ID устройства уже используется)" };
  }
}

export async function rotateControllerSecretAction(controllerId: string): Promise<ActionState> {
  const secret = await rotateControllerSecret(controllerId);
  revalidatePath("/settings");
  return { success: "Секрет обновлён. Новый секрет показывается один раз:", data: { secret } };
}

export async function checkOfflineControllersAction(): Promise<ActionState> {
  const result = await checkOfflineControllers();
  revalidatePath("/settings");
  revalidatePath("/");
  return { success: `Проверено. Переведено в offline: ${result.offlined}` };
}

export async function createLiquidAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = createLiquidSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await createLiquid(parsed.data);
  revalidatePath("/settings");
  revalidatePath("/liquids");
  return { success: "Жидкость добавлена" };
}

export async function toggleLiquidActiveAction(id: string, active: boolean) {
  await updateLiquid(id, { active });
  revalidatePath("/settings");
  revalidatePath("/liquids");
}

export async function createContainerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = createContainerSchema.safeParse({
    machineId: formData.get("machineId"),
    name: formData.get("name"),
    liquidId: formData.get("liquidId") || undefined,
    threshold: formData.get("threshold") || 20,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await createContainer(parsed.data);
  revalidatePath("/settings");
  revalidatePath("/liquids");
  return { success: "Ёмкость добавлена" };
}

export async function toggleContainerActiveAction(id: string, active: boolean) {
  await updateContainer(id, { active });
  revalidatePath("/settings");
  revalidatePath("/liquids");
}
