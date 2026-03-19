import * as React from "react";
import { Layout } from "@/components/layout";
import { PageHeader, Button, Badge, Card, Dialog, Input, Label } from "@/components/ui";
import { useListProjects, useGetMe, useListReferentials } from "@workspace/api-client-react";
import { useCreateProjectMutation } from "@/hooks/use-api";
import { formatStatus, getStatusColor, formatLabelType, formatDate } from "@/lib/utils";
import { Plus, Search, FolderOpen, Calendar, MapPin } from "lucide-react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1, "Nom requis"),
  description: z.string().optional(),
  labelType: z.enum(["construction", "life", "ready"]),
  referentialId: z.coerce.number().optional(),
  location: z.string().optional(),
  surface: z.coerce.number().optional()
});

export default function ProjectList() {
  const { data: user } = useGetMe();
  const [search, setSearch] = React.useState("");
  const { data: projects, isLoading } = useListProjects({ search });
  const [createOpen, setCreateOpen] = React.useState(false);

  const canCreate = user?.role === 'owner' || user?.role === 'admin';

  return (
    <Layout>
      <PageHeader title="Dossiers" description="Gérez les projets de labellisation">
        {canCreate && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Nouveau dossier
          </Button>
        )}
      </PageHeader>

      <div className="mb-6 flex gap-4">
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Rechercher un dossier..." 
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-muted animate-pulse rounded-2xl" />)}
        </div>
      ) : projects?.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-dashed">
          <FolderOpen className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-1">Aucun dossier trouvé</h3>
          <p className="text-muted-foreground">Créez votre premier dossier pour commencer.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects?.map(p => (
            <Link key={p.id} href={`/projects/${p.id}`} className="block group">
              <Card className="h-full hover:border-primary/50 hover:shadow-lg transition-all duration-300">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <Badge className={getStatusColor(p.status)} variant="outline">
                      {formatStatus(p.status)}
                    </Badge>
                    <Badge variant="secondary" className="bg-secondary/50">
                      {formatLabelType(p.labelType)}
                    </Badge>
                  </div>
                  
                  <h3 className="text-xl font-bold font-display text-foreground group-hover:text-primary transition-colors line-clamp-1 mb-2">
                    {p.name}
                  </h3>
                  
                  <div className="space-y-2 mt-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      <span className="truncate">{p.location || "Non défini"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      <span>Modifié le {formatDate(p.updatedAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="px-6 py-4 bg-muted/20 border-t flex justify-between items-center text-sm">
                  <span className="text-muted-foreground truncate max-w-[150px]">Porteur: {p.ownerName}</span>
                  {p.evaluatorName && <span className="font-medium text-primary">Éval: {p.evaluatorName}</span>}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {canCreate && <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />}
    </Layout>
  );
}

function CreateProjectDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const create = useCreateProjectMutation();
  const { data: referentials } = useListReferentials();
  
  const form = useForm<z.infer<typeof createSchema>>({
    resolver: zodResolver(createSchema),
    defaultValues: { labelType: "construction" }
  });

  const onSubmit = (data: z.infer<typeof createSchema>) => {
    create.mutate({ data }, {
      onSuccess: () => {
        onOpenChange(false);
        form.reset();
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Nouveau dossier" description="Initialisez un nouveau projet de labellisation.">
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
        <div>
          <Label>Nom du projet</Label>
          <Input {...form.register("name")} placeholder="Ex: Tour Horizon" />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Type de Label</Label>
            <select className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" {...form.register("labelType")}>
              <option value="construction">Construction</option>
              <option value="life">Life</option>
              <option value="ready">Ready</option>
            </select>
          </div>
          <div>
            <Label>Référentiel cible</Label>
            <select className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" {...form.register("referentialId")}>
              <option value="">Sélectionner...</option>
              {referentials?.filter(r => r.active).map(r => (
                <option key={r.id} value={r.id}>{r.name} ({r.version})</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <Label>Localisation</Label>
          <Input {...form.register("location")} placeholder="Ville, Pays" />
        </div>

        <div>
          <Label>Surface (m²)</Label>
          <Input type="number" {...form.register("surface")} placeholder="Ex: 5000" />
        </div>

        <div className="pt-4 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? "Création..." : "Créer le dossier"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
