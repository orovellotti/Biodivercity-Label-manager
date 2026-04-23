import { Router, type IRouter } from "express";
import { db, projectsTable, usersTable, generatedDocumentsTable, paymentsTable, commentsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { getSessionUserId, getSessionUser, canAccessProject } from "./auth";
import { generateContractPdf, generateInvoicePdf, generateCgvPdf, generateCertificatePdf } from "../lib/pdf";
import { sendNotification, sendEmail } from "../lib/notifier";
import crypto from "crypto";

const router: IRouter = Router();

const DEFAULT_AMOUNT = 7500;
const DEFAULT_VAT = 20;

async function loadProjectWithOwner(projectId: number) {
  const [row] = await db
    .select({ project: projectsTable, owner: usersTable })
    .from(projectsTable)
    .innerJoin(usersTable, eq(projectsTable.ownerId, usersTable.id))
    .where(eq(projectsTable.id, projectId));
  return row;
}

router.post("/projects/:id/register-officially", async (req, res): Promise<void> => {
  const u = await getSessionUser(req);
  if (!u) { res.status(401).json({ error: "Not authenticated" }); return; }
  if (u.role !== "admin") { res.status(403).json({ error: "Admin only" }); return; }
  const userId = u.id;
  const projectId = parseInt(req.params.id);
  const row = await loadProjectWithOwner(projectId);
  if (!row) { res.status(404).json({ error: "Project not found" }); return; }
  if (row.project.officialRegistrationAt) {
    res.status(400).json({ error: "Already officially registered" });
    return;
  }

  const now = new Date();
  const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const contractRef = `CTR-${yearMonth}-${String(projectId).padStart(4, "0")}`;
  const invoiceRef = `INV-${yearMonth}-${String(projectId).padStart(4, "0")}`;

  await db.insert(generatedDocumentsTable).values([
    { projectId, kind: "contract", reference: contractRef, amountHt: DEFAULT_AMOUNT, vatRate: DEFAULT_VAT, status: "issued" },
    { projectId, kind: "invoice", reference: invoiceRef, amountHt: DEFAULT_AMOUNT, vatRate: DEFAULT_VAT, status: "issued" },
    { projectId, kind: "cgv", reference: `CGV-${yearMonth}`, status: "issued" },
  ]);

  await db.insert(paymentsTable).values({
    projectId,
    invoiceReference: invoiceRef,
    amount: Math.round(DEFAULT_AMOUNT * (1 + DEFAULT_VAT / 100)),
    method: "manual",
    status: "pending",
  });

  await db.update(projectsTable).set({
    officialRegistrationAt: now,
    contractStatus: "sent",
    paymentStatus: "pending",
    status: row.project.status === "draft" ? "submitted" : row.project.status,
    submittedAt: row.project.submittedAt ?? now,
  }).where(eq(projectsTable.id, projectId));

  await db.insert(commentsTable).values({
    projectId,
    authorId: userId,
    content: `Enregistrement officiel demandé. Contrat ${contractRef} et facture ${invoiceRef} émis.`,
    commentType: "status_change",
  });

  await sendNotification(row.project.ownerId, {
    title: "Contrat et facture émis",
    message: `Le contrat ${contractRef} et la facture ${invoiceRef} ont été émis pour le projet "${row.project.name}".`,
    type: "billing",
    projectId, projectName: row.project.name,
  });
  await sendEmail({
    toUserId: row.project.ownerId,
    templateCode: "official_registration",
    vars: {
      ownerName: row.owner.fullName,
      projectName: row.project.name,
      contractRef, invoiceRef,
      amountTtc: Math.round(DEFAULT_AMOUNT * (1 + DEFAULT_VAT / 100)).toLocaleString("fr-FR") + " €",
    },
  });

  res.json({ ok: true, contractRef, invoiceRef });
});

router.get("/projects/:id/billing", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req.cookies?.session);
  if (!userId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const projectId = parseInt(req.params.id);
  if (!(await canAccessProject(userId, projectId))) { res.status(403).json({ error: "Forbidden" }); return; }
  const docs = await db.select().from(generatedDocumentsTable)
    .where(eq(generatedDocumentsTable.projectId, projectId))
    .orderBy(desc(generatedDocumentsTable.createdAt));
  const pays = await db.select().from(paymentsTable)
    .where(eq(paymentsTable.projectId, projectId))
    .orderBy(desc(paymentsTable.createdAt));
  res.json({ generatedDocuments: docs, payments: pays });
});

router.post("/projects/:id/payments/:paymentId/mark-paid", async (req, res): Promise<void> => {
  const u = await getSessionUser(req);
  if (!u) { res.status(401).json({ error: "Not authenticated" }); return; }
  if (u.role !== "admin") { res.status(403).json({ error: "Admin only" }); return; }
  const userId = u.id;
  const projectId = parseInt(req.params.id);
  const paymentId = parseInt(req.params.paymentId);
  const bankRef = (req.body?.bankReference || "").toString().trim() || null;

  const result = await db.update(paymentsTable).set({
    status: "paid",
    paidAt: new Date(),
    bankReference: bankRef,
    recordedById: userId,
  }).where(and(eq(paymentsTable.id, paymentId), eq(paymentsTable.projectId, projectId))).returning();
  if (!result.length) { res.status(404).json({ error: "Payment not found for this project" }); return; }

  await db.update(generatedDocumentsTable).set({ status: "paid" })
    .where(and(eq(generatedDocumentsTable.projectId, projectId), eq(generatedDocumentsTable.kind, "invoice")));

  await db.update(projectsTable).set({
    paymentStatus: "paid",
    contractStatus: "signed",
  }).where(eq(projectsTable.id, projectId));

  const row = await loadProjectWithOwner(projectId);
  if (row) {
    await db.insert(commentsTable).values({
      projectId, authorId: userId,
      content: `Paiement encaissé${bankRef ? ` (réf. bancaire : ${bankRef})` : ""}. Le projet peut entrer en évaluation.`,
      commentType: "status_change",
    });
    await sendNotification(row.project.ownerId, {
      title: "Paiement reçu",
      message: `Le paiement pour le projet "${row.project.name}" a été enregistré. Votre dossier peut maintenant être traité.`,
      type: "billing", projectId, projectName: row.project.name,
    });
    await sendEmail({
      toUserId: row.project.ownerId,
      templateCode: "payment_received",
      vars: { ownerName: row.owner.fullName, projectName: row.project.name },
    });
  }

  res.json({ ok: true });
});

router.get("/projects/:id/contract.pdf", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req.cookies?.session);
  if (!userId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const projectId = parseInt(req.params.id);
  if (!(await canAccessProject(userId, projectId))) { res.status(403).json({ error: "Forbidden" }); return; }
  const row = await loadProjectWithOwner(projectId);
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  const [contract] = await db.select().from(generatedDocumentsTable)
    .where(and(eq(generatedDocumentsTable.projectId, projectId), eq(generatedDocumentsTable.kind, "contract")))
    .orderBy(desc(generatedDocumentsTable.createdAt));
  if (!contract) { res.status(404).json({ error: "Contract not generated" }); return; }
  let amoName: string | null = null;
  if (row.project.amoId) {
    const [a] = await db.select().from(usersTable).where(eq(usersTable.id, row.project.amoId));
    amoName = a?.fullName ?? null;
  }
  const pdf = await generateContractPdf({
    reference: contract.reference,
    projectName: row.project.name,
    projectLocation: row.project.location,
    projectSurface: row.project.surface,
    ownerName: row.owner.fullName,
    ownerOrg: row.owner.organization,
    amoName,
    labelType: row.project.labelType,
    amountHt: contract.amountHt ?? DEFAULT_AMOUNT,
    vatRate: contract.vatRate ?? DEFAULT_VAT,
    date: contract.createdAt,
  });
  res.set("Content-Type", "application/pdf").set("Content-Disposition", `inline; filename="${contract.reference}.pdf"`).send(pdf);
});

router.get("/projects/:id/invoice.pdf", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req.cookies?.session);
  if (!userId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const projectId = parseInt(req.params.id);
  if (!(await canAccessProject(userId, projectId))) { res.status(403).json({ error: "Forbidden" }); return; }
  const row = await loadProjectWithOwner(projectId);
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  const [inv] = await db.select().from(generatedDocumentsTable)
    .where(and(eq(generatedDocumentsTable.projectId, projectId), eq(generatedDocumentsTable.kind, "invoice")))
    .orderBy(desc(generatedDocumentsTable.createdAt));
  if (!inv) { res.status(404).json({ error: "Invoice not generated" }); return; }
  const due = new Date(inv.createdAt); due.setDate(due.getDate() + 30);
  const pdf = await generateInvoicePdf({
    reference: inv.reference,
    projectName: row.project.name,
    ownerName: row.owner.fullName,
    ownerOrg: row.owner.organization,
    amountHt: inv.amountHt ?? DEFAULT_AMOUNT,
    vatRate: inv.vatRate ?? DEFAULT_VAT,
    date: inv.createdAt,
    dueDate: due,
  });
  res.set("Content-Type", "application/pdf").set("Content-Disposition", `inline; filename="${inv.reference}.pdf"`).send(pdf);
});

router.get("/projects/:id/cgv.pdf", async (req, res): Promise<void> => {
  const pdf = await generateCgvPdf();
  res.set("Content-Type", "application/pdf").set("Content-Disposition", `inline; filename="CGV-BiodiverCity.pdf"`).send(pdf);
});

router.get("/projects/:id/certificate.pdf", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req.cookies?.session);
  if (!userId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const projectId = parseInt(req.params.id);
  if (!(await canAccessProject(userId, projectId))) { res.status(403).json({ error: "Forbidden" }); return; }
  const row = await loadProjectWithOwner(projectId);
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  if (row.project.status !== "certified") {
    res.status(400).json({ error: "Project is not certified yet" });
    return;
  }
  let code = row.project.certificateCode;
  if (!code) {
    code = "BC-" + crypto.randomBytes(4).toString("hex").toUpperCase();
    await db.update(projectsTable).set({ certificateCode: code }).where(eq(projectsTable.id, projectId));
  }
  const host = req.get("host");
  const proto = req.protocol;
  const verifyUrl = `${proto}://${host}/api/verify/${code}`;
  const pdf = await generateCertificatePdf({
    certificateCode: code,
    projectName: row.project.name,
    projectLocation: row.project.location,
    ownerName: row.owner.fullName,
    ownerOrg: row.owner.organization,
    labelType: row.project.labelType,
    certifiedAt: row.project.certifiedAt ?? new Date(),
    verifyUrl,
  });
  res.set("Content-Type", "application/pdf").set("Content-Disposition", `inline; filename="certificate-${code}.pdf"`).send(pdf);
});

router.get("/verify/:code", async (req, res): Promise<void> => {
  const code = req.params.code;
  const row = await db
    .select({ project: projectsTable, owner: usersTable })
    .from(projectsTable)
    .innerJoin(usersTable, eq(projectsTable.ownerId, usersTable.id))
    .where(eq(projectsTable.certificateCode, code));
  if (!row.length) {
    res.status(404).send(`<!doctype html><html><head><meta charset="utf-8"><title>Certificat introuvable</title><style>body{font-family:system-ui;padding:60px;background:#fcfcf7;color:#0e1f2c;text-align:center}</style></head><body><h1>Certificat introuvable</h1><p>Le code <code>${code}</code> ne correspond à aucun certificat valide.</p></body></html>`);
    return;
  }
  const p = row[0].project;
  const o = row[0].owner;
  const labelLong = p.labelType === "life" ? "BiodiverCity Life" : "BiodiverCity Construction";
  res.set("Content-Type", "text/html; charset=utf-8").send(`<!doctype html><html><head><meta charset="utf-8"><title>Certificat ${code} — vérifié</title><style>
    body{font-family:system-ui,-apple-system,sans-serif;padding:48px 24px;background:#fcfcf7;color:#0e1f2c;max-width:640px;margin:auto}
    .badge{display:inline-block;background:#7CB342;color:white;padding:6px 14px;border-radius:20px;font-size:13px;font-weight:600;margin-bottom:24px}
    h1{color:#1C9AB7;margin:0 0 8px}
    .row{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee}
    .row span:first-child{color:#666;font-size:14px}
    .row span:last-child{font-weight:600}
    .code{font-family:monospace;background:#fff;border:1px solid #eee;padding:12px;border-radius:8px;text-align:center;margin-top:24px;font-size:14px}
  </style></head><body>
    <div class="badge">✓ Certificat authentique</div>
    <h1>${p.name}</h1>
    <p style="color:#666">Label ${labelLong}</p>
    <div class="row"><span>Maître d'ouvrage</span><span>${o.fullName}${o.organization ? " — " + o.organization : ""}</span></div>
    <div class="row"><span>Localisation</span><span>${p.location ?? "—"}</span></div>
    <div class="row"><span>Date de délivrance</span><span>${p.certifiedAt ? new Date(p.certifiedAt).toLocaleDateString("fr-FR", {day:"numeric",month:"long",year:"numeric"}) : "—"}</span></div>
    <div class="code">Code : ${code}</div>
  </body></html>`);
});

export default router;
