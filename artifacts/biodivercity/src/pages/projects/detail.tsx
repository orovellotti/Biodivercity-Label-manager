import * as React from "react";
import { useRoute } from "wouter";
import { Layout } from "@/components/layout";
import { PageHeader, Badge, Button, Card, CardContent, CardHeader, CardTitle, Dialog, Input, Label, Textarea } from "@/components/ui";
import { useGetProject, useGetProjectScoring, useGetProjectEvaluations, useListProjectDocuments, useListProjectComments, useListUsers } from "@workspace/api-client-react";
import { useTransitionProjectMutation, useSaveEvaluationMutation, useUploadDocumentMutation, useAddCommentMutation } from "@/hooks/use-api";
import { formatStatus, getStatusColor, formatLabelType, formatDate, formatGradeColor, cn } from "@/lib/utils";
import { FileText, MessageSquare, ShieldAlert, BarChart3, AlertCircle, CheckCircle, Clock, CheckCircle2, FileUp, Building2, MapPin } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const id = parseInt(params?.id || "0");
  const { data: project, isLoading } = useGetProject(id);
  const [tab, setTab] = React.useState<"overview"|"evaluation"|"documents"|"audit">("overview");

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
  const { data: docs } = useListProjectDocuments(projectId);
  const upload = useUploadDocumentMutation(projectId);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // In a real app we'd convert to base64, here we simulate it
    const reader = new FileReader();
    reader.onload = (event) => {
      upload.mutate({
        id: projectId,
        data: {
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          category: "proof",
          content: event.target?.result as string
        }
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-muted/50 p-4 rounded-xl border border-dashed">
        <div>
          <h3 className="font-semibold">Documents & Preuves</h3>
          <p className="text-sm text-muted-foreground">Ajoutez les pièces justificatives au dossier.</p>
        </div>
        <div className="relative">
          <Input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleUpload} disabled={upload.isPending} />
          <Button type="button" variant="outline" className="pointer-events-none">
            {upload.isPending ? "Envoi..." : <><FileUp className="h-4 w-4 mr-2" /> Uploader</>}
          </Button>
        </div>
      </div>

      <div className="bg-card border rounded-2xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted text-muted-foreground text-xs uppercase">
            <tr>
              <th className="px-6 py-4">Fichier</th>
              <th className="px-6 py-4">Catégorie</th>
              <th className="px-6 py-4">Taille</th>
              <th className="px-6 py-4">Ajouté le</th>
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
              </tr>
            ))}
            {docs?.length === 0 && (
              <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">Aucun document</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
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
