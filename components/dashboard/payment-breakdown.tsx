import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRubles } from "@/lib/money";
import { CreditCard, Smartphone, Banknote, CircleDollarSign } from "lucide-react";

export function PaymentBreakdown({
  card,
  sbp,
  cash,
  other,
}: {
  card: number;
  sbp: number;
  cash: number;
  other: number;
}) {
  const rows = [
    { label: "Карты", value: card, icon: CreditCard },
    { label: "СБП", value: sbp, icon: Smartphone },
    { label: "Наличные", value: cash, icon: Banknote },
    ...(other > 0 ? [{ label: "Другое", value: other, icon: CircleDollarSign }] : []),
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Способы оплаты</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {rows.map((row) => (
          <div key={row.label} className="bg-muted/60 flex items-center gap-3 rounded-lg p-3">
            <row.icon className="text-primary size-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs">{row.label}</p>
              <p className="truncate text-base font-semibold">{formatRubles(row.value)}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
