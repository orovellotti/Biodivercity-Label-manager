import * as React from "react";
import { Layout } from "@/components/layout";
import { PageHeader, Button, Card, Dialog, Input, Label, Badge } from "@/components/ui";
import { useListReferentials } from "@workspace/api-client-react";
import { useCreateReferentialMutation } from "@/hooks/use-api";
import { formatLabelType, formatDate } from "@/lib/utils";
import { Plus, BookOpen } from "lucide-react";

export default function ReferentialsAdmin() {
  const { data: refs, isLoading } = useListReferentials();
  const [open, setOpen] = React.useState(false);
  const create = useCreateReferentialMutation();

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    create.mutate({ data: {
      name: fd.get('name') as string,
      version: fd.get('version') as string,
      labelType: fd.get('labelType') as any,
    }}, { onSuccess: () => setOpen(false) });
  };

  return (
    <Layout>
      <PageHeader title="Référentiels" description="Gestion des versions du cadre d'évaluation">
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2"/> Nouveau Référentiel</Button>
      </PageHeader>

      <div className="grid gap-6">
        {refs?.map(r => (
          <Card key={r.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <BookOpen className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-bold text-lg">{r.name}</h3>
                  <Badge variant={r.active ? "default" : "secondary"}>{r.active ? "Actif" : "Archivé"}</Badge>
                </div>
                <p className="text-sm text-muted-foreground flex gap-4">
                  <span>Version: {r.version}</span>
                  <span>Type: {formatLabelType(r.labelType)}</span>
                  <span>Créé le {formatDate(r.createdAt)}</span>
                </p>
              </div>
            </div>
            <Button variant="outline">Gérer les critères</Button>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen} title="Nouveau Référentiel">
        <form onSubmit={handleCreate} className="space-y-4 mt-4">
          <div><Label>Nom</Label><Input name="name" required placeholder="Ex: Référentiel Construction 2025" /></div>
          <div><Label>Version</Label><Input name="version" required placeholder="Ex: v3.1" /></div>
          <div>
            <Label>Type de Label</Label>
            <select name="labelType" className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <option value="construction">Construction</option>
              <option value="life">Life</option>
              <option value="ready">Ready</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button type="submit" disabled={create.isPending}>Créer</Button>
          </div>
        </form>
      </Dialog>
    </Layout>
  );
}
