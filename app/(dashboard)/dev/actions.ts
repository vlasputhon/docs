"use server";

import { revalidatePath } from "next/cache";
import {
  simulateSale,
  simulateSensorState,
  simulateControllerOffline,
  simulateControllerOnline,
} from "@/lib/dev/simulator";

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/automats");
  revalidatePath("/liquids");
  revalidatePath("/analytics");
  revalidatePath("/telegram");
  revalidatePath("/dev");
}

export async function devCreateSaleAction(machineId: string) {
  await simulateSale(machineId);
  revalidateAll();
}

export async function devSetSensorLowAction(sensorId: string) {
  await simulateSensorState(sensorId, "LOW_LEVEL");
  revalidateAll();
}

export async function devSetSensorNormalAction(sensorId: string) {
  await simulateSensorState(sensorId, "NORMAL");
  revalidateAll();
}

export async function devControllerOfflineAction(controllerId: string) {
  await simulateControllerOffline(controllerId);
  revalidateAll();
}

export async function devControllerOnlineAction(controllerId: string) {
  await simulateControllerOnline(controllerId);
  revalidateAll();
}
