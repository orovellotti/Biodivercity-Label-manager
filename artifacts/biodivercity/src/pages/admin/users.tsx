import * as React from "react";
import { Layout } from "@/components/layout";
import { PageHeader, Button, Dialog, Input, Label, Badge } from "@/components/ui";
import { useListUsers } from "@workspace/api-client-react";
import { useCreateUserMutation } from "@/hooks/use-api";
import { Plus, User as UserIcon } from "lucide-react";

export default function UsersAdmin() {
  const { data: users, isLoading } = useListUsers();
  const [open, setOpen] = React.useState(false);
  const create = useCreateUserMutation();

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    create.mutate({ data: {
      email: fd.get('email') as string,
      password: fd.get('password') as string,
      fullName: fd.get('fullName') as string,
      role: fd.get('role') as any,
      organization: fd.get('organization') as string,
    }}, { onSuccess: () => setOpen(false) });
  };

  return (
    <Layout>
      <PageHeader title="Utilisateurs" description="Gérez les accès et rôles">
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2"/> Nouvel Utilisateur</Button>
      </PageHeader>

      <div className="bg-card border rounded-2xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted text-muted-foreground text-xs uppercase">
            <tr>
              <th className="px-6 py-4">Nom / Email</th>
              <th className="px-6 py-4">Rôle</th>
              <th className="px-6 py-4">Organisation</th>
              <th className="px-6 py-4">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users?.map(u => (
              <tr key={u.id} className="hover:bg-muted/30">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">{u.fullName.charAt(0)}</div>
                    <div>
                      <p className="font-bold text-foreground">{u.fullName}</p>
                      <p className="text-muted-foreground text-xs">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4"><Badge variant="outline" className="capitalize">{u.role}</Badge></td>
                <td className="px-6 py-4">{u.organization || "—"}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1.5 ${u.active ? 'text-green-600' : 'text-red-600'}`}>
                    <span className={`h-2 w-2 rounded-full ${u.active ? 'bg-green-600' : 'bg-red-600'}`} />
                    {u.active ? "Actif" : "Inactif"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen} title="Ajouter un utilisateur">
        <form onSubmit={handleCreate} className="space-y-4 mt-4">
          <div><Label>Nom complet</Label><Input name="fullName" required placeholder="Jean Dupont" /></div>
          <div><Label>Email</Label><Input name="email" type="email" required placeholder="jean@exemple.com" /></div>
          <div><Label>Mot de passe</Label><Input name="password" type="password" required /></div>
          <div>
            <Label>Rôle</Label>
            <select name="role" className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <option value="owner">Porteur de projet</option>
              <option value="evaluator">Évaluateur accrédité</option>
              <option value="verifier">Vérificateur</option>
              <option value="admin">Administrateur (CIBI)</option>
            </select>
          </div>
          <div><Label>Organisation</Label><Input name="organization" placeholder="Nom de l'entreprise" /></div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button type="submit" disabled={create.isPending}>Créer l'utilisateur</Button>
          </div>
        </form>
      </Dialog>
    </Layout>
  );
}
