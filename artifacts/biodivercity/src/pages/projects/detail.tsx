import * as React from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { PageHeader, Badge, Button, Card, CardContent, CardHeader, CardTitle, Dialog, Input, Label, Textarea } from "@/components/ui";
import { useGetProject, useGetProjectScoring, useGetProjectEvaluations, useListProjectDocuments, useListProjectComments, useListUsers, useGetMe } from "@workspace/api-client-react";
import { useTransitionProjectMutation, useSaveEvaluationMutation, useUploadDocumentMutation, useAddCommentMutation } from "@/hooks/use-api";
import { formatStatus, getStatusColor, formatLabelType, formatDate, formatGradeColor, cn } from "@/lib/utils";
import { apiExtra, uploadFileToStorage } from "@/lib/api-extra";
import { FileText, MessageSquare, ShieldAlert, BarChart3, AlertCircle, CheckCircle, Clock, CheckCircle2, FileUp, Building2, MapPin, MessagesSquare, Receipt, Download, Send, ExternalLink } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const id = parseInt(params?.id || "0");
  const { data: project, isLoading } = useGetProject(id);
  const [tab, setTab] = React.useState<"overview"|"evaluation"|"documents"|"chat"|"billing"|"audit">("overview");

  if (isLoading || !project) return <Layout><div className="animate-pulse h-64 bg-muted rounded-2xl" /></Layout>;

  return (
    <Layout>
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <div className="flex items-center gap-3">
            <Badge className={cn("text-sm py-1 px-3", getStatusColor(project.status))} variant="outline">
              {formatStatus(project.status)}
            </Badge>
            <Badge variant="secondary">{formatLabelType(project.labelType)}</Badge>
          </div>
          <WorkflowActions project={project} />
        </div>
        <h1 className="text-4xl font-bold font-display text-foreground">{project.name}</h1>
        <p className="text-muted-foreground mt-2 flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {project.location || "Non défini"}</span>
          <span className="flex items-center gap-1"><Building2 className="h-4 w-4" /> {project.surface ? `${project.surface} m²` : "Surface N/A"}</span>
          <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> Créé le {formatDate(project.createdAt)}</span>
        </p>
      </div>

      <div className="flex space-x-1 border-b mb-8 overflow-x-auto">
        {[
          { id: "overview", label: "Aperçu", icon: <BarChart3 className="w-4 h-4 mr-2" /> },
          { id: "evaluation", label: "Évaluation", icon: <CheckCircle className="w-4 h-4 mr-2" /> },
          { id: "documents", label: "Documents", icon: <FileText className="w-4 h-4 mr-2" /> },
          { id: "chat", label: "Discussion", icon: <MessagesSquare className="w-4 h-4 mr-2" /> },
          { id: "billing", label: "Contrat & Facturation", icon: <Receipt className="w-4 h-4 mr-2" /> },
          { id: "audit", label: "Historique & Audit", icon: <MessageSquare className="w-4 h-4 mr-2" /> },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={cn(
              "flex items-center px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
              tab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
            )}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab project={project} />}
      {tab === "evaluation" && <EvaluationTab projectId={id} projectStatus={project.status} />}
      {tab === "documents" && <DocumentsTab projectId={id} />}
      {tab === "chat" && <ChatTab projectId={id} />}
      {tab === "billing" && <BillingTab project={project} />}
      {tab === "audit" && <AuditTab projectId={id} />}
    </Layout>
  );
}

function WorkflowActions({ project }: { project: any }) {
  const transition = useTransitionProjectMutation(project.id);
  const { data: users } = useListUsers({ role: 'verifier' });
  const [open, setOpen] = React.useState(false);
  const [action, setAction] = React.useState<any>(null);
  
  const handleAction = (act: string) => {
    if (act === "submit_to_verifier") {
      setAction(act); setOpen(true);
    } else {
      transition.mutate({ id: project.id, data: { action: act as any } });
    }
  };

  const actions = [];
  if (project.status === "draft") actions.push({ label: "Soumettre", id: "start_evaluation", variant: "default" });
  if (project.status === "evaluating") {
    actions.push({ label: "Demander Correction", id: "request_correction", variant: "outline" });
    actions.push({ label: "Soumettre à l'Audit", id: "submit_to_verifier", variant: "default" });
  }
  if (project.status === "correction") actions.push({ label: "Reprendre l'évaluation", id: "start_evaluation", variant: "default" });
  if (project.status === "verification") {
    actions.push({ label: "Refuser (Audit)", id: "reject_audit", variant: "destructive" });
    actions.push({ label: "Valider (Audit)", id: "approve_audit", variant: "default" });
  }
  if (project.status === "audited") {
    actions.push({ label: "Refuser Label", id: "refuse", variant: "destructive" });
    actions.push({ label: "Certifier", id: "certify", variant: "default" });
  }

  return (
    <>
      <div className="flex gap-2">
        {actions.map(a => (
          <Button key={a.id} variant={a.variant as any} onClick={() => handleAction(a.id)} disabled={transition.isPending}>
            {a.label}
          </Button>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen} title="Assigner un vérificateur">
        <div className="mt-4 space-y-4">
          <Label>Sélectionner le vérificateur</Label>
          <select id="verifier" className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            {users?.map(u => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </select>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button onClick={() => {
              const vid = (document.getElementById('verifier') as HTMLSelectElement).value;
              transition.mutate({ id: project.id, data: { action: action, verifierId: parseInt(vid) } }, { onSuccess: () => setOpen(false) });
            }}>Confirmer</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

function OverviewTab({ project }: { project: any }) {
  return (
    <div className="grid lg:grid-cols-3 gap-8">
      <div className="col-span-2 space-y-6">
        <Card>
          <CardHeader><CardTitle>Détails du projet</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground whitespace-pre-wrap">{project.description || "Aucune description fournie."}</p>
            <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Référentiel</p>
                <p className="font-semibold">{project.referentialVersion || "Non assigné"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Phase</p>
                <p className="font-semibold capitalize">{project.phase || "Non définie"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {project.scoring && (
          <Card>
            <CardHeader><CardTitle>Résumé de notation</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 mb-6 p-4 rounded-xl bg-muted/50">
                <div className="flex-1">
                  <p className="text-sm font-medium">Complétion de l'évaluation</p>
                  <div className="w-full bg-muted-foreground/20 rounded-full h-2.5 mt-2">
                    <div className="bg-primary h-2.5 rounded-full" style={{ width: `${project.scoring.completionPercent}%` }} />
                  </div>
                </div>
                <div className="text-2xl font-bold font-display">{project.scoring.completionPercent}%</div>
              </div>
              
              <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
                {project.scoring.axes.map((axis: any) => (
                  <div key={axis.axisNumber} className="p-4 border rounded-xl flex flex-col items-center justify-center text-center">
                    <div className={cn("h-12 w-12 rounded-full flex items-center justify-center text-xl font-bold mb-2", formatGradeColor(axis.grade))}>
                      {axis.grade}
                    </div>
                    <p className="text-xs font-medium text-muted-foreground">{axis.axisName}</p>
                    <p className="text-sm font-bold mt-1">{axis.totalPoints} / {axis.maxPoints} pts</p>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 flex items-center gap-2">
                {project.scoring.eligible ? (
                  <Badge variant="secondary" className="bg-logo-green/15 text-logo-green"><CheckCircle2 className="w-4 h-4 mr-1"/> Éligible au label</Badge>
                ) : (
                  <Badge variant="secondary" className="bg-destructive/10 text-destructive"><AlertCircle className="w-4 h-4 mr-1"/> Non éligible</Badge>
                )}
                <span className="text-sm text-muted-foreground">{project.scoring.eligibilityDetails}</span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      
      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Équipe</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Porteur</p>
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">{project.ownerName.charAt(0)}</div>
                <p className="font-medium text-sm">{project.ownerName}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Évaluateur</p>
              {project.evaluatorName ? (
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">{project.evaluatorName.charAt(0)}</div>
                  <p className="font-medium text-sm">{project.evaluatorName}</p>
                </div>
              ) : <p className="text-sm text-muted-foreground italic">Non assigné</p>}
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Vérificateur</p>
              {project.verifierName ? (
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs">{project.verifierName.charAt(0)}</div>
                  <p className="font-medium text-sm">{project.verifierName}</p>
                </div>
              ) : <p className="text-sm text-muted-foreground italic">Non assigné</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function EvaluationTab({ projectId, projectStatus }: { projectId: number, projectStatus: string }) {
  const { data: evals } = useGetProjectEvaluations(projectId);
  const saveEval = useSaveEvaluationMutation(projectId);
  const [selected, setSelected] = React.useState<any>(null);
  const readonly = projectStatus === 'certified' || projectStatus === 'audited';

  const AXES = [
    { num: 1, name: "Engagement", subtitle: "L'engagement du maître d'ouvrage" },
    { num: 2, name: "Moyens mis en œuvre", subtitle: "Le projet / maîtrise d'œuvre" },
    { num: 3, name: "Bénéfices écologiques", subtitle: "Le potentiel écologique / écologue" },
    { num: 4, name: "Bénéfices pour les usagers", subtitle: "L'usage / les utilisateurs" },
  ];

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="col-span-2 space-y-8">
        {AXES.map(axis => {
          const axisEvals = evals?.filter(e => e.axisNumber === axis.num) || [];
          if (axisEvals.length === 0) return null;
          
          return (
            <div key={axis.num} className="space-y-3">
              <div className="border-b pb-2">
                <h3 className="text-lg font-bold font-display">Axe {axis.num} — {axis.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{axis.subtitle}</p>
              </div>
              <div className="space-y-2">
                {axisEvals.map(ev => (
                  <div 
                    key={ev.id} 
                    onClick={() => setSelected(ev)}
                    className={cn(
                      "p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-colors",
                      selected?.id === ev.id ? "bg-primary/5 border-primary shadow-sm" : "bg-card hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 text-center text-xs font-bold bg-muted py-1 rounded text-muted-foreground">{ev.criterionCode}</div>
                      <span className="font-medium text-sm">{ev.criterionName}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      {ev.score !== null && <Badge variant="secondary">{ev.score} / {ev.maxPoints} pts</Badge>}
                      {ev.justification ? <MessageSquare className="h-4 w-4 text-primary" /> : <ShieldAlert className="h-4 w-4 text-muted-foreground/50" />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="col-span-1">
        <Card className="sticky top-20">
          <CardHeader>
            <CardTitle>Évaluer le critère</CardTitle>
          </CardHeader>
          <CardContent>
            {selected ? (
              <form onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.target as HTMLFormElement);
                saveEval.mutate({ 
                  id: projectId, 
                  data: { criterionId: selected.criterionId, score: Number(fd.get('score')), justification: fd.get('justification') as string } 
                }, { onSuccess: () => { /* maybe show toast */ }});
              }} className="space-y-4">
                <div className="p-3 bg-muted rounded-xl mb-4 text-sm font-medium">
                  {selected.criterionCode} - {selected.criterionName}
                </div>
                
                <div>
                  <Label>Score (Max: {selected.maxPoints})</Label>
                  <Input type="number" name="score" defaultValue={selected.score ?? ''} max={selected.maxPoints} min={0} required disabled={readonly} />
                </div>
                
                <div>
                  <Label>Justification / Commentaire</Label>
                  <Textarea name="justification" defaultValue={selected.justification || ''} className="min-h-[120px]" required disabled={readonly} />
                </div>

                {!readonly && (
                  <Button type="submit" className="w-full" disabled={saveEval.isPending}>
                    {saveEval.isPending ? "Enregistrement..." : "Enregistrer"}
                  </Button>
                )}
              </form>
            ) : (
              <div className="py-12 text-center text-muted-foreground text-sm">
                Sélectionnez un critère dans la liste pour l'évaluer.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DocumentsTab({ projectId }: { projectId: number }) {
  const qc = useQueryClient();
  const { data: docs } = useListProjectDocuments(projectId);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [category, setCategory] = React.useState("proof");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const { uploadURL } = await uploadFileToStorage(file);
      await apiExtra.confirmUpload(projectId, {
        uploadURL,
        fileName: file.name,
        fileType: file.type || "application/octet-stream",
        fileSize: file.size,
        category,
      });
      qc.invalidateQueries({ queryKey: ["/projects", projectId, "documents"] });
      // Also invalidate via the generated client's key shape
      qc.invalidateQueries();
    } catch (err: any) {
      setError(err.message || "Échec de l'envoi");
    } finally {
      setUploading(false);
      (e.target as HTMLInputElement).value = "";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-muted/50 p-4 rounded-xl border border-dashed">
        <div>
          <h3 className="font-semibold">Documents & Preuves</h3>
          <p className="text-sm text-muted-foreground">Téléversement direct vers le stockage sécurisé.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            data-testid="select-category"
          >
            <option value="proof">Preuve / Justificatif</option>
            <option value="plan">Plan / Schéma</option>
            <option value="report">Rapport</option>
            <option value="photo">Photo</option>
            <option value="other">Autre</option>
          </select>
          <div className="relative">
            <Input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleUpload} disabled={uploading} data-testid="input-file" />
            <Button type="button" variant="outline" className="pointer-events-none">
              {uploading ? "Envoi…" : <><FileUp className="h-4 w-4 mr-2" /> Téléverser</>}
            </Button>
          </div>
        </div>
      </div>
      {error && <div className="text-sm text-destructive flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {error}</div>}

      <div className="bg-card border rounded-2xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted text-muted-foreground text-xs uppercase">
            <tr>
              <th className="px-6 py-4">Fichier</th>
              <th className="px-6 py-4">Catégorie</th>
              <th className="px-6 py-4">Taille</th>
              <th className="px-6 py-4">Ajouté le</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {docs?.map(d => (
              <tr key={d.id} className="hover:bg-muted/30">
                <td className="px-6 py-4 font-medium flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" /> {d.fileName}
                </td>
                <td className="px-6 py-4 capitalize">{d.category}</td>
                <td className="px-6 py-4">{Math.round(d.fileSize / 1024)} KB</td>
                <td className="px-6 py-4 text-muted-foreground">{formatDate(d.createdAt)}</td>
                <td className="px-6 py-4 text-right">
                  <a href={apiExtra.documentDownloadUrl(d.id)} target="_blank" rel="noreferrer" className="text-primary text-xs flex items-center gap-1 justify-end">
                    <Download className="h-3 w-3" /> Télécharger
                  </a>
                </td>
              </tr>
            ))}
            {docs?.length === 0 && (
              <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">Aucun document</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ChatTab({ projectId }: { projectId: number }) {
  const qc = useQueryClient();
  const { data: me } = useGetMe();
  const { data: messages } = useQuery<any[]>({
    queryKey: ["chat", projectId],
    queryFn: () => apiExtra.listChat(projectId),
    refetchInterval: 5000,
  });
  const [content, setContent] = React.useState("");
  const send = useMutation({
    mutationFn: (text: string) => apiExtra.postChat(projectId, text),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["chat", projectId] }); setContent(""); },
  });
  const endRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages?.length]);

  return (
    <div className="max-w-3xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MessagesSquare className="h-5 w-5 text-primary" /> Discussion du projet</CardTitle>
          <p className="text-sm text-muted-foreground">Échangez avec l'équipe : MOA, AMO, évaluateur, vérificateur.</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-2 mb-4" data-testid="chat-thread">
            {messages?.length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-12">Aucun message pour le moment.</div>
            )}
            {messages?.map((m) => {
              const mine = me?.id === m.authorId;
              return (
                <div key={m.id} className={cn("flex gap-2", mine ? "justify-end" : "justify-start")} data-testid={`msg-${m.id}`}>
                  {!mine && (
                    <div className="h-8 w-8 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                      {m.authorName.charAt(0)}
                    </div>
                  )}
                  <div className={cn("max-w-[75%] p-3 rounded-2xl text-sm",
                    mine ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted rounded-bl-sm"
                  )}>
                    {!mine && <div className="text-[11px] font-bold mb-1 opacity-80">{m.authorName} <span className="opacity-60 font-normal">· {m.authorRole}</span></div>}
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    <div className={cn("text-[10px] mt-1.5", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>
                      {new Date(m.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (content.trim()) send.mutate(content.trim()); }}
            className="flex gap-2 border-t pt-4">
            <Input value={content} onChange={(e) => setContent(e.target.value)} placeholder="Écrire un message…" data-testid="chat-input" />
            <Button type="submit" disabled={!content.trim() || send.isPending} data-testid="chat-send">
              <Send className="h-4 w-4 mr-1" /> Envoyer
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function BillingTab({ project }: { project: any }) {
  const qc = useQueryClient();
  const { data: me } = useGetMe();
  const { data: billing, isLoading } = useQuery<any>({
    queryKey: ["billing", project.id],
    queryFn: () => apiExtra.getBilling(project.id),
  });

  const registerMut = useMutation({
    mutationFn: () => apiExtra.registerOfficially(project.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["billing", project.id] });
      qc.invalidateQueries();
    },
  });

  const markPaidMut = useMutation({
    mutationFn: (paymentId: number) => apiExtra.markPaid(project.id, paymentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["billing", project.id] });
      qc.invalidateQueries();
    },
  });

  const docs: any[] = billing?.generatedDocuments || [];
  const pays: any[] = billing?.payments || [];
  const isAdmin = me?.role === "admin";
  const registered = !!project.officialRegistrationAt;

  return (
    <div className="space-y-6 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Receipt className="h-5 w-5 text-primary" /> Enregistrement officiel</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <StatusPill label="Contrat" value={registered ? (project.contractStatus || "sent") : "Non émis"} />
            <StatusPill label="Paiement" value={registered ? (project.paymentStatus || "pending") : "—"} />
            <StatusPill label="Enregistré le" value={project.officialRegistrationAt ? formatDate(project.officialRegistrationAt) : "—"} />
          </div>

          {!registered && isAdmin && (
            <div className="border border-dashed rounded-xl p-4 bg-amber-50/50">
              <p className="text-sm mb-3">
                L'enregistrement officiel génère le contrat de labellisation, la facture et les CGV. Il déclenche l'envoi automatique au maître d'ouvrage.
              </p>
              <Button onClick={() => registerMut.mutate()} disabled={registerMut.isPending} data-testid="btn-register-officially">
                {registerMut.isPending ? "Émission…" : "Émettre le contrat & la facture"}
              </Button>
            </div>
          )}
          {!registered && !isAdmin && (
            <div className="text-sm text-muted-foreground italic">En attente de l'émission du contrat par l'administrateur.</div>
          )}
        </CardContent>
      </Card>

      {registered && (
        <>
          <Card>
            <CardHeader><CardTitle>Documents générés</CardTitle></CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-3">
                <DocLink projectId={project.id} kind="contract" docs={docs} label="Contrat de labellisation" url={apiExtra.contractUrl(project.id)} />
                <DocLink projectId={project.id} kind="invoice" docs={docs} label="Facture" url={apiExtra.invoiceUrl(project.id)} />
                <DocLink projectId={project.id} kind="cgv" docs={docs} label="Conditions générales (CGV)" url={apiExtra.cgvUrl(project.id)} />
                {project.status === "certified" && (
                  <DocLink projectId={project.id} kind="certificate" docs={docs} label="Certificat de labellisation" url={apiExtra.certificateUrl(project.id)} highlight />
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Paiements</CardTitle></CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead className="bg-muted text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="text-left px-4 py-3">Référence</th>
                    <th className="text-left px-4 py-3">Montant</th>
                    <th className="text-left px-4 py-3">Statut</th>
                    <th className="text-left px-4 py-3">Payé le</th>
                    <th className="text-right px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pays.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs">{p.invoiceReference}</td>
                      <td className="px-4 py-3">{(p.amount).toLocaleString("fr-FR")} € TTC</td>
                      <td className="px-4 py-3">
                        {p.status === "paid"
                          ? <Badge variant="secondary" className="bg-emerald-50 text-emerald-700"><CheckCircle2 className="h-3 w-3 mr-1" /> Payé</Badge>
                          : <Badge variant="secondary" className="bg-amber-50 text-amber-700"><Clock className="h-3 w-3 mr-1" /> En attente</Badge>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{p.paidAt ? formatDate(p.paidAt) : "—"}</td>
                      <td className="px-4 py-3 text-right">
                        {p.status !== "paid" && isAdmin && (
                          <Button size="sm" variant="outline" onClick={() => markPaidMut.mutate(p.id)} disabled={markPaidMut.isPending} data-testid={`btn-mark-paid-${p.id}`}>
                            Marquer payé
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {pays.length === 0 && !isLoading && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Aucun paiement</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function StatusPill({ label, value }: { label: string; value: string }) {
  const niceMap: Record<string, string> = {
    pending: "En attente", paid: "Payé", sent: "Envoyé", signed: "Signé",
    not_required: "Non requis", "Non émis": "Non émis", "—": "—",
  };
  const tone = value === "paid" || value === "signed" ? "bg-emerald-50 text-emerald-700"
    : value === "pending" || value === "sent" ? "bg-amber-50 text-amber-700"
    : "bg-muted text-foreground";
  return (
    <div className="border rounded-xl p-3">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={cn("inline-block mt-1 px-2 py-0.5 rounded-full text-sm font-medium", tone)}>{niceMap[value] || value}</div>
    </div>
  );
}

function DocLink({ docs, kind, label, url, highlight }: { projectId: number; docs: any[]; kind: string; label: string; url: string; highlight?: boolean }) {
  const doc = docs.find((d) => d.kind === kind);
  return (
    <a href={url} target="_blank" rel="noreferrer" data-testid={`doc-${kind}`}
      className={cn(
        "flex items-center justify-between gap-3 p-4 rounded-xl border transition-colors hover:bg-muted/40",
        highlight ? "border-emerald-300 bg-emerald-50/40" : "",
      )}>
      <div className="flex items-center gap-3">
        <FileText className={cn("h-5 w-5", highlight ? "text-emerald-700" : "text-primary")} />
        <div>
          <div className="font-medium text-sm">{label}</div>
          {doc && <div className="text-xs text-muted-foreground font-mono">{doc.reference}</div>}
        </div>
      </div>
      <ExternalLink className="h-4 w-4 text-muted-foreground" />
    </a>
  );
}

function AuditTab({ projectId }: { projectId: number }) {
  const { data: comments } = useListProjectComments(projectId);
  const add = useAddCommentMutation(projectId);
  const [content, setContent] = React.useState("");

  const submit = () => {
    if (!content.trim()) return;
    add.mutate({ id: projectId, data: { content, commentType: 'comment' } }, {
      onSuccess: () => setContent("")
    });
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div className="bg-card border p-4 rounded-2xl flex gap-4">
        <Textarea 
          placeholder="Ajouter un commentaire, une demande de correction..." 
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="min-h-[100px]"
        />
        <div className="flex flex-col justify-end">
          <Button onClick={submit} disabled={add.isPending || !content.trim()}>
            Envoyer
          </Button>
        </div>
      </div>

      <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
        {comments?.map((c, i) => (
          <div key={c.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-primary/20 text-primary font-bold text-xs shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10">
              {c.authorName.charAt(0)}
            </div>
            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-2xl border bg-card shadow-sm">
              <div className="flex justify-between items-start mb-1">
                <span className="font-bold text-sm text-foreground">{c.authorName} <span className="font-normal text-muted-foreground ml-1">({c.authorRole})</span></span>
              </div>
              <p className="text-sm text-foreground/80 mt-2">{c.content}</p>
              <div className="text-[11px] text-muted-foreground mt-3 font-medium">
                {new Date(c.createdAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
