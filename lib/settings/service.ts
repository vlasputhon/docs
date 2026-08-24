import { prisma } from "@/lib/db/prisma";

const DEFAULTS: Record<string, string> = {
  sensorDebounceMs: process.env.SENSOR_DEBOUNCE_MS ?? "5000",
  controllerOfflineThresholdMs: process.env.CONTROLLER_OFFLINE_THRESHOLD_MS ?? "600000",
};

export async function getSetting(key: string): Promise<string> {
  const row = await prisma.systemSetting.findUnique({ where: { key } });
  return row?.value ?? DEFAULTS[key] ?? "";
}

export async function getSettingNumber(key: string): Promise<number> {
  const value = await getSetting(key);
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export async function setSetting(key: string, value: string) {
  return prisma.systemSetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function getAllSettings() {
  const rows = await prisma.systemSetting.findMany();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    sensorDebounceMs: Number(map.get("sensorDebounceMs") ?? DEFAULTS.sensorDebounceMs),
    controllerOfflineThresholdMs: Number(
      map.get("controllerOfflineThresholdMs") ?? DEFAULTS.controllerOfflineThresholdMs,
    ),
    demoMode: process.env.DEMO_MODE !== "false",
  };
}
