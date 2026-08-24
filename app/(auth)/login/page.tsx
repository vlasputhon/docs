import { Droplets } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <div className="bg-background flex min-h-screen w-full items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <div className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-xl">
            <Droplets className="size-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">СУХОЙ ТУМАН</h1>
          <p className="text-muted-foreground text-sm">Аналитика</p>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-foreground text-base font-medium">Вход в систему</h2>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>

        <p className="text-muted-foreground mt-6 text-center text-xs">
          Демо-доступ: owner@dryfog.local / dryfog2026
        </p>
      </div>
    </div>
  );
}
