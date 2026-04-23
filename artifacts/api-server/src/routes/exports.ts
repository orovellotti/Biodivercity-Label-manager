import { Router, type IRouter } from "express";
import ExcelJS from "exceljs";
import { db, projectsTable, usersTable, paymentsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getSessionUser } from "./auth";

async function requireAdmin(req: any, res: any): Promise<boolean> {
  const u = await getSessionUser(req);
  if (!u) { res.status(401).json({ error: "Not authenticated" }); return false; }
  if (u.role !== "admin") { res.status(403).json({ error: "Admin only" }); return false; }
  return true;
}

const router: IRouter = Router();

const ownerA = alias(usersTable, "owner");
const evalA = alias(usersTable, "evaluator");
const verifA = alias(usersTable, "verifier");

async function loadProjects() {
  return db.select({
    id: projectsTable.id,
    name: projectsTable.name,
    labelType: projectsTable.labelType,
    status: projectsTable.status,
    location: projectsTable.location,
    surface: projectsTable.surface,
    contractStatus: projectsTable.contractStatus,
    paymentStatus: projectsTable.paymentStatus,
    submittedAt: projectsTable.submittedAt,
    certifiedAt: projectsTable.certifiedAt,
    ownerName: ownerA.fullName,
    ownerOrg: ownerA.organization,
    evaluatorName: evalA.fullName,
    verifierName: verifA.fullName,
  })
  .from(projectsTable)
  .innerJoin(ownerA, eq(projectsTable.ownerId, ownerA.id))
  .leftJoin(evalA, eq(projectsTable.evaluatorId, evalA.id))
  .leftJoin(verifA, eq(projectsTable.verifierId, verifA.id))
  .orderBy(desc(projectsTable.updatedAt));
}

const STATUS_FR: Record<string, string> = {
  draft: "Brouillon", submitted: "Soumis", evaluating: "En évaluation",
  correction: "En correction", verification: "Vérification", audited: "Audité",
  certified: "Certifié", refused: "Refusé", expired: "Expiré",
};

router.get("/exports/projects.csv", async (req, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;
  const rows = await loadProjects();
  const header = ["ID","Nom","Label","Statut","Localisation","Surface (m²)","MOA","Organisation MOA","Évaluateur","Vérificateur","Statut contrat","Statut paiement","Soumis le","Certifié le"];
  const lines = [header.join(";")];
  for (const r of rows) {
    const cells = [
      r.id, r.name, r.labelType === "life" ? "Life" : "Construction",
      STATUS_FR[r.status] ?? r.status, r.location ?? "", r.surface ?? "",
      r.ownerName, r.ownerOrg ?? "", r.evaluatorName ?? "", r.verifierName ?? "",
      r.contractStatus, r.paymentStatus,
      r.submittedAt ? new Date(r.submittedAt).toLocaleDateString("fr-FR") : "",
      r.certifiedAt ? new Date(r.certifiedAt).toLocaleDateString("fr-FR") : "",
    ];
    lines.push(cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"));
  }
  res.set("Content-Type", "text/csv; charset=utf-8")
    .set("Content-Disposition", `attachment; filename="projets-biodivercity.csv"`)
    .send("\uFEFF" + lines.join("\n"));
});

router.get("/exports/projects.xlsx", async (req, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;
  const rows = await loadProjects();
  const wb = new ExcelJS.Workbook();
  wb.creator = "BiodiverCity";
  const ws = wb.addWorksheet("Projets");
  ws.columns = [
    { header: "ID", key: "id", width: 6 },
    { header: "Nom", key: "name", width: 38 },
    { header: "Label", key: "labelType", width: 14 },
    { header: "Statut", key: "status", width: 16 },
    { header: "Localisation", key: "location", width: 28 },
    { header: "Surface (m²)", key: "surface", width: 14 },
    { header: "MOA", key: "ownerName", width: 22 },
    { header: "Organisation", key: "ownerOrg", width: 22 },
    { header: "Évaluateur", key: "evaluatorName", width: 20 },
    { header: "Vérificateur", key: "verifierName", width: 20 },
    { header: "Contrat", key: "contractStatus", width: 14 },
    { header: "Paiement", key: "paymentStatus", width: 14 },
    { header: "Soumis le", key: "submittedAt", width: 14 },
    { header: "Certifié le", key: "certifiedAt", width: 14 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1C9AB7" } };
  for (const r of rows) {
    ws.addRow({
      ...r,
      labelType: r.labelType === "life" ? "Life" : "Construction",
      status: STATUS_FR[r.status] ?? r.status,
      submittedAt: r.submittedAt ? new Date(r.submittedAt) : null,
      certifiedAt: r.certifiedAt ? new Date(r.certifiedAt) : null,
    });
  }

  // Payments sheet
  const ws2 = wb.addWorksheet("Paiements");
  const pays = await db.select().from(paymentsTable).orderBy(desc(paymentsTable.createdAt));
  ws2.columns = [
    { header: "ID", key: "id", width: 6 },
    { header: "Projet", key: "projectId", width: 10 },
    { header: "Référence facture", key: "invoiceReference", width: 22 },
    { header: "Montant TTC", key: "amount", width: 14 },
    { header: "Statut", key: "status", width: 12 },
    { header: "Méthode", key: "method", width: 12 },
    { header: "Réf bancaire", key: "bankReference", width: 22 },
    { header: "Payé le", key: "paidAt", width: 14 },
  ];
  ws2.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws2.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8922A" } };
  for (const p of pays) ws2.addRow(p);

  const buf = await wb.xlsx.writeBuffer();
  res.set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    .set("Content-Disposition", `attachment; filename="biodivercity-export.xlsx"`)
    .send(Buffer.from(buf));
});

export default router;
