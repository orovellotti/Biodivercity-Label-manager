import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Textarea, Badge } from "@/components/ui";
import { apiExtra } from "@/lib/api-extra";
import { Mail, Save, Inbox, AlertCircle, CheckCircle2 } from "lucide-react";

type Tpl = { id: number; code: string; name: string; subject: string; body: string; description: string | null };

export default function EmailTemplatesAdmin() {
  const qc = useQueryClient();
  const { data: tpls, isLoading } = useQuery<Tpl[]>({
    queryKey: ["email-templates"],
    queryFn: () => apiExtra.listEmailTemplates(),
  });
  const { data: log } = useQuery<any[]>({
    queryKey: ["email-log"],
    queryFn: () => apiExtra.listEmailLog(),
  });
  const [selectedId, setSelectedId] = React.useState<number | null>(null);
  const [tab, setTab] = React.useState<"templates" | "log">("templates");

  React.useEffect(() => {
    if (!selectedId && tpls && tpls.length) setSelectedId(tpls[0].id);
  }, [tpls, selectedId]);

  const selected = tpls?.find((t) => t.id === selectedId) || null;

  const update = useMutation({
    mutationFn: (data: { id: number; subject: string; body: string }) =>
      apiExtra.updateEmailTemplate(data.id, { subject: data.subject, body: data.body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["email-templates"] }),
  });

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold font-display flex items-center gap-3">
          <Mail className="h-8 w-8 text-primary" /> Modèles d'e-mail
        </h1>
        <p className="text-muted-foreground mt-1">Personnalisez les communications envoyées aux utilisateurs.</p>
      </div>

      <div className="flex gap-1 border-b mb-6">
        <button onClick={() => setTab("templates")} data-testid="tab-templates"
          className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === "templates" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}>
          Modèles
        </button>
        <button onClick={() => setTab("log")} data-testid="tab-log"
          className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === "log" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}>
          Historique d'envoi
        </button>
      </div>

      {tab === "templates" && (
        <div className="grid lg:grid-cols-[280px_1fr] gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Modèles disponibles</CardTitle></CardHeader>
            <CardContent className="p-2">
              {isLoading && <div className="p-4 text-sm text-muted-foreground">Chargement…</div>}
              <div className="space-y-1">
                {tpls?.map((t) => (
                  <button key={t.id} onClick={() => setSelectedId(t.id)} data-testid={`tpl-${t.code}`}
                    className={`w-full text-left p-3 rounded-xl text-sm transition-colors ${selectedId === t.id ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}>
                    <div className="font-semibold">{t.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5 font-mono">{t.code}</div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {selected && (
            <Card>
              <CardHeader>
                <CardTitle>{selected.name}</CardTitle>
                {selected.description && <p className="text-sm text-muted-foreground">{selected.description}</p>}
              </CardHeader>
              <CardContent>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.target as HTMLFormElement);
                  update.mutate({ id: selected.id, subject: f.get("subject") as string, body: f.get("body") as string });
                }} className="space-y-4">
                  <div>
                    <Label>Objet de l'e-mail</Label>
                    <Input name="subject" defaultValue={selected.subject} key={selected.id + "_s"} data-testid="input-subject" />
                  </div>
                  <div>
                    <Label>Corps du message</Label>
                    <Textarea name="body" defaultValue={selected.body} key={selected.id + "_b"} className="min-h-[280px] font-mono text-xs" data-testid="input-body" />
                    <p className="text-xs text-muted-foreground mt-2">
                      Variables disponibles : <code>{`{{ownerName}}`}</code>, <code>{`{{projectName}}`}</code>, <code>{`{{contractRef}}`}</code>, <code>{`{{invoiceRef}}`}</code>, <code>{`{{amountTtc}}`}</code>, <code>{`{{certificateCode}}`}</code>, <code>{`{{verifyUrl}}`}</code>, <code>{`{{newStatus}}`}</code>, <code>{`{{recipientName}}`}</code>.
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={update.isPending} data-testid="btn-save">
                      <Save className="h-4 w-4 mr-2" />
                      {update.isPending ? "Enregistrement…" : "Enregistrer"}
                    </Button>
                  </div>
                  {update.isSuccess && (
                    <div className="text-sm text-emerald-600 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4" /> Modèle enregistré.
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {tab === "log" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Inbox className="h-5 w-5" /> Historique d'envoi (100 derniers)</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-muted text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3">Date</th>
                  <th className="text-left px-4 py-3">Destinataire</th>
                  <th className="text-left px-4 py-3">Modèle</th>
                  <th className="text-left px-4 py-3">Objet</th>
                  <th className="text-left px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {log?.map((e) => (
                  <tr key={e.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 text-muted-foreground">{new Date(e.sentAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className="px-4 py-3">{e.toEmail}</td>
                    <td className="px-4 py-3 font-mono text-xs">{e.templateCode}</td>
                    <td className="px-4 py-3">{e.subject}</td>
                    <td className="px-4 py-3">
                      {e.status === "sent" ? (
                        <Badge variant="secondary" className="bg-emerald-50 text-emerald-700">Envoyé</Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-rose-50 text-rose-700"><AlertCircle className="h-3 w-3 mr-1" />Erreur</Badge>
                      )}
                    </td>
                  </tr>
                ))}
                {log?.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">Aucun e-mail envoyé pour le moment.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </Layout>
  );
}
