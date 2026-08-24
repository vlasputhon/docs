import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { MachineCreateForm } from "@/components/machines/machine-form";

export default function NewMachinePage() {
  return (
    <div>
      <PageHeader
        title="Новый аппарат"
        description="Аппарат появится со статусом «Нет данных», пока не будет привязан терминал Vendotek."
      />
      <Card className="max-w-lg">
        <CardContent className="pt-5">
          <MachineCreateForm />
        </CardContent>
      </Card>
    </div>
  );
}
