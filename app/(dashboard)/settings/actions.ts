"use server";

import { revalidatePath } from "next/cache";
import { testVendotekConnection, syncVendotek } from "@/lib/vendotek/service";
import { createController, rotateControllerSecret, checkOfflineControllers } from "@/lib/iot/service";
import {
  createLiquid,
  createContainer,
  updateLiquid,
  updateContainer,
  deleteContainer,
} from "@/lib/liquids/service";
import { receiveStock, refillContainer, litersToMl } from "@/lib/warehouse/service";
import { importVendotekCsvReport, linkVendotekTerminal } from "@/lib/vendotek/service";
import { setSetting } from "@/lib/settings/service";
import { rublesToKopecks } from "@/lib/money";
import {
  systemSettingsSchema,
  createControllerSchema,
  createLiquidSchema,
  createContainerSchema,
  updateContainerSchema,
  receiveStockSchema,
  refillContainerSchema,
  linkVendotekTerminalSchema,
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

export async function linkVendotekTerminalAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = linkVendotekTerminalSchema.safeParse({
    machineId: formData.get("machineId"),
    externalId: formData.get("externalId"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await linkVendotekTerminal(parsed.data.machineId, parsed.data.externalId);
    revalidatePath("/settings");
    revalidatePath("/automats");
    return { success: `Терминал ${parsed.data.externalId} привязан` };
  } catch {
    return { error: "Не удалось привязать терминал (возможно, такой Terminal ID уже используется)" };
  }
}

export async function importVendotekCsvAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Выберите CSV-файл отчёта TDO/TDU" };
  }

  try {
    const csvText = await file.text();
    const result = await importVendotekCsvReport(csvText);
    revalidatePath("/settings");
    revalidatePath("/automats");
    revalidatePath("/");

    const unmatchedNote =
      result.unmatchedTerminalIds.length > 0
        ? ` Не привязаны к аппаратам (пропущены): ${result.unmatchedTerminalIds.join(", ")}.`
        : "";

    return {
      success: `Импорт завершён. Новых: ${result.imported}, обновлено: ${result.updated}, строк пропущено: ${result.skippedRows}.${unmatchedNote}`,
    };
  } catch {
    return { error: "Не удалось разобрать файл. Проверьте, что это экспорт отчёта TDO/TDU из TMS." };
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
  await setSetting("controllerOfflineThresholdMs", String(parsed.data.controllerOfflineThresholdMs));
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

export async function createLiquidAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = createLiquidSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    manufacturer: formData.get("manufacturer") || undefined,
    priceRubles: formData.get("priceRubles") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await createLiquid({
    name: parsed.data.name,
    description: parsed.data.description,
    manufacturer: parsed.data.manufacturer,
    pricePerLiterKopecks:
      parsed.data.priceRubles != null ? rublesToKopecks(parsed.data.priceRubles) : undefined,
  });
  revalidatePath("/settings");
  revalidatePath("/liquids");
  return { success: "Химия добавлена в каталог" };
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
    position: formData.get("position") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await createContainer(parsed.data);
  revalidatePath("/settings");
  revalidatePath("/liquids");
  revalidatePath(`/automats/${parsed.data.machineId}`);
  return { success: "Ёмкость добавлена" };
}

export async function toggleContainerActiveAction(id: string, active: boolean) {
  await updateContainer(id, { active });
  revalidatePath("/settings");
  revalidatePath("/liquids");
}

function revalidateContainer(machineId: string) {
  revalidatePath("/settings");
  revalidatePath("/liquids");
  revalidatePath(`/automats/${machineId}`);
}

export async function updateContainerAction(
  containerId: string,
  machineId: string,
  formData: FormData,
): Promise<ActionState> {
  const parsed = updateContainerSchema.safeParse({
    name: formData.get("name"),
    liquidId: formData.get("liquidId") || undefined,
    position: formData.get("position") || undefined,
    active: formData.get("active") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await updateContainer(containerId, {
    name: parsed.data.name,
    liquidId: parsed.data.liquidId || null,
    position: parsed.data.position,
    active: parsed.data.active,
  });
  revalidateContainer(machineId);
  return { success: "Ёмкость обновлена" };
}

/** Удаляет ёмкость. Подтверждение запрашивается на клиенте перед вызовом. */
export async function deleteContainerAction(containerId: string, machineId: string) {
  await deleteContainer(containerId);
  revalidateContainer(machineId);
}

function revalidateWarehouse() {
  revalidatePath("/settings");
  revalidatePath("/liquids");
  revalidatePath("/automats");
}

export async function receiveStockAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = receiveStockSchema.safeParse({
    liquidId: formData.get("liquidId"),
    quantityLiters: formData.get("quantityLiters"),
    priceRubles: formData.get("priceRubles") || undefined,
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await receiveStock({
      liquidId: parsed.data.liquidId,
      quantityMl: litersToMl(parsed.data.quantityLiters),
      pricePerLiterKopecks:
        parsed.data.priceRubles != null ? rublesToKopecks(parsed.data.priceRubles) : undefined,
      note: parsed.data.note,
    });
    revalidateWarehouse();
    return { success: `Приход оформлен: +${parsed.data.quantityLiters} л` };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Не удалось оформить приход" };
  }
}

export async function refillContainerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = refillContainerSchema.safeParse({
    containerId: formData.get("containerId"),
    quantityLiters: formData.get("quantityLiters"),
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await refillContainer({
      containerId: parsed.data.containerId,
      quantityMl: litersToMl(parsed.data.quantityLiters),
      note: parsed.data.note,
    });
    revalidateWarehouse();
    return { success: `Заправлено ${parsed.data.quantityLiters} л` };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Не удалось выполнить заправку" };
  }
}
