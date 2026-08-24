"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "./password";
import { createSession, destroySession } from "./session";
import { loginSchema } from "@/lib/validation/auth";
import { logIntegration } from "@/lib/logging/service";

export interface LoginState {
  error?: string;
}

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Некорректные данные" };
  }

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    await logIntegration("AUTH", "WARN", "Неудачная попытка входа: пользователь не найден");
    return { error: "Неверный email или пароль" };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    await logIntegration("AUTH", "WARN", "Неудачная попытка входа: неверный пароль", {
      userId: user.id,
    });
    return { error: "Неверный email или пароль" };
  }

  await createSession({ userId: user.id, email: user.email, name: user.name });
  await logIntegration("AUTH", "INFO", "Успешный вход", { userId: user.id });

  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
