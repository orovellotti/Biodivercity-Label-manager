import { Router, type IRouter } from "express";
import { eq, ilike, and, desc, sql } from "drizzle-orm";
import { db, projectsTable, usersTable, documentsTable, commentsTable } from "@workspace/db";
import {
  ListProjectsQueryParams,
  ListProjectsResponse,
  CreateProjectBody,
  GetProjectParams,
  GetProjectResponse,
  UpdateProjectParams,
  UpdateProjectBody,
  UpdateProjectResponse,
  SubmitProjectParams,
  SubmitProjectBody,
  SubmitProjectResponse,
  TransitionProjectParams,
  TransitionProjectBody,
  TransitionProjectResponse,
} from "@workspace/api-zod";
import { getSessionUserId } from "./auth";
import { alias } from "drizzle-orm/pg-core";

const router: IRouter = Router();

const ownerAlias = alias(usersTable, "owner");
const evaluatorAlias = alias(usersTable, "evaluator");
const verifierAlias = alias(usersTable, "verifier");

async function getProjectWithUsers(projectId: number) {
  const rows = await db
    .select({
      project: projectsTable,
      ownerName: ownerAlias.fullName,
      evaluatorName: evaluatorAlias.fullName,
      verifierName: verifierAlias.fullName,
    })
    .from(projectsTable)
    .innerJoin(ownerAlias, eq(projectsTable.ownerId, ownerAlias.id))
    .leftJoin(evaluatorAlias, eq(projectsTable.evaluatorId, evaluatorAlias.id))
    .leftJoin(verifierAlias, eq(projectsTable.verifierId, verifierAlias.id))
    .where(eq(projectsTable.id, projectId));

  if (!rows.length) return null;
  const row = rows[0];
  let amoName: string | null = null;
  if (row.project.amoId) {
    const [a] = await db
      .select({ fullName: ownerAlias.fullName })
      .from(ownerAlias)
      .where(eq(ownerAlias.id, row.project.amoId));
    amoName = a?.fullName ?? null;
  }
  return {
    ...row.project,
    ownerName: row.ownerName,
    evaluatorName: row.evaluatorName,
    verifierName: row.verifierName,
    amoName,
  };
}

function extraProjectFields(p: Awaited<ReturnType<typeof getProjectWithUsers>>) {
  if (!p) return {};
  return {
    amoId: p.amoId ?? null,
    amoName: p.amoName ?? null,
    contractStatus: p.contractStatus,
    paymentStatus: p.paymentStatus,
    certificateCode: p.certificateCode ?? null,
    officialRegistrationAt: p.officialRegistrationAt ?? null,
  };
}

function formatProject(p: NonNullable<Awaited<ReturnType<typeof getProjectWithUsers>>>) {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    labelType: p.labelType,
    status: p.status,
    phase: p.phase,
    ownerId: p.ownerId,
    ownerName: p.ownerName,
    evaluatorId: p.evaluatorId,
    evaluatorName: p.evaluatorName ?? null,
    verifierId: p.verifierId,
    verifierName: p.verifierName ?? null,
    referentialId: p.referentialId,
    referentialVersion: null,
    location: p.location,
    surface: p.surface,
    submittedAt: p.submittedAt ?? null,
    certifiedAt: p.certifiedAt ?? null,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

router.get("/projects", async (req, res): Promise<void> => {
  const query = ListProjectsQueryParams.safeParse(req.query);
  const conditions = [];

  if (query.success && query.data.status) {
    conditions.push(eq(projectsTable.status, query.data.status));
  }
  if (query.success && query.data.labelType) {
    conditions.push(eq(projectsTable.labelType, query.data.labelType));
  }
  if (query.success && query.data.search) {
    conditions.push(ilike(projectsTable.name, `%${query.data.search}%`));
  }
  if (query.success && query.data.assignedTo) {
    conditions.push(eq(projectsTable.evaluatorId, query.data.assignedTo));
  }

  const rows = await db
    .select({
      project: projectsTable,
      ownerName: ownerAlias.fullName,
      evaluatorName: evaluatorAlias.fullName,
      verifierName: verifierAlias.fullName,
    })
    .from(projectsTable)
    .innerJoin(ownerAlias, eq(projectsTable.ownerId, ownerAlias.id))
    .leftJoin(evaluatorAlias, eq(projectsTable.evaluatorId, evaluatorAlias.id))
    .leftJoin(verifierAlias, eq(projectsTable.verifierId, verifierAlias.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(projectsTable.updatedAt));

  res.json(
    ListProjectsResponse.parse(
      rows.map((r) =>
        formatProject({
          ...r.project,
          ownerName: r.ownerName,
          evaluatorName: r.evaluatorName,
          verifierName: r.verifierName,
        })
      )
    )
  );
});

router.post("/projects", async (req, res): Promise<void> => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const sessionUserId = getSessionUserId(req.cookies?.session);
  if (!sessionUserId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [project] = await db
    .insert(projectsTable)
    .values({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      labelType: parsed.data.labelType,
      ownerId: sessionUserId,
      referentialId: parsed.data.referentialId ?? null,
      location: parsed.data.location ?? null,
      surface: parsed.data.surface ?? null,
    })
    .returning();

  const full = await getProjectWithUsers(project.id);
  if (!full) {
    res.status(500).json({ error: "Failed to create project" });
    return;
  }

  res.status(201).json(formatProject(full));
});

router.get("/projects/:id", async (req, res): Promise<void> => {
  const params = GetProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const full = await getProjectWithUsers(params.data.id);
  if (!full) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const docs = await db
    .select({
      doc: documentsTable,
      uploaderName: usersTable.fullName,
    })
    .from(documentsTable)
    .innerJoin(usersTable, eq(documentsTable.uploadedById, usersTable.id))
    .where(eq(documentsTable.projectId, params.data.id))
    .orderBy(desc(documentsTable.createdAt));

  const cmts = await db
    .select({
      comment: commentsTable,
      authorName: usersTable.fullName,
      authorRole: usersTable.role,
    })
    .from(commentsTable)
    .innerJoin(usersTable, eq(commentsTable.authorId, usersTable.id))
    .where(eq(commentsTable.projectId, params.data.id))
    .orderBy(desc(commentsTable.createdAt))
    .limit(20);

  const formatted = formatProject(full);
  const parsed = GetProjectResponse.parse({
    ...formatted,
      documents: docs.map((d) => ({
        id: d.doc.id,
        projectId: d.doc.projectId,
        criterionId: d.doc.criterionId,
        fileName: d.doc.fileName,
        fileType: d.doc.fileType,
        fileSize: d.doc.fileSize,
        category: d.doc.category,
        uploadedById: d.doc.uploadedById,
        uploadedByName: d.uploaderName,
        createdAt: d.doc.createdAt,
      })),
      recentComments: cmts.map((c) => ({
        id: c.comment.id,
        projectId: c.comment.projectId,
        authorId: c.comment.authorId,
        authorName: c.authorName,
        authorRole: c.authorRole,
        content: c.comment.content,
        commentType: c.comment.commentType,
        createdAt: c.comment.createdAt,
      })),
    });
  res.json({ ...parsed, ...extraProjectFields(full) });
});

router.patch("/projects/:id", async (req, res): Promise<void> => {
  const params = UpdateProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.name) updateData.name = parsed.data.name;
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
  if (parsed.data.location !== undefined) updateData.location = parsed.data.location;
  if (parsed.data.surface !== undefined) updateData.surface = parsed.data.surface;
  if (parsed.data.phase) updateData.phase = parsed.data.phase;

  await db
    .update(projectsTable)
    .set(updateData)
    .where(eq(projectsTable.id, params.data.id));

  const full = await getProjectWithUsers(params.data.id);
  if (!full) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  res.json(UpdateProjectResponse.parse(formatProject(full)));
});

router.post("/projects/:id/submit", async (req, res): Promise<void> => {
  const params = SubmitProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = SubmitProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await db
    .update(projectsTable)
    .set({
      status: "submitted",
      evaluatorId: parsed.data.evaluatorId,
      submittedAt: new Date(),
    })
    .where(eq(projectsTable.id, params.data.id));

  const full = await getProjectWithUsers(params.data.id);
  if (!full) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  res.json(SubmitProjectResponse.parse(formatProject(full)));
});

const validTransitions: Record<string, Record<string, string>> = {
  submitted: { start_evaluation: "evaluating" },
  evaluating: { request_correction: "correction", submit_to_verifier: "verification" },
  correction: { start_evaluation: "evaluating" },
  verification: { approve_audit: "audited", reject_audit: "correction" },
  audited: { certify: "certified", refuse: "refused" },
  certified: { expire: "expired" },
};

router.post("/projects/:id/transition", async (req, res): Promise<void> => {
  const params = TransitionProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = TransitionProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [current] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, params.data.id));

  if (!current) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const allowed = validTransitions[current.status];
  if (!allowed || !allowed[parsed.data.action]) {
    res.status(400).json({
      error: `Cannot perform '${parsed.data.action}' on project with status '${current.status}'`,
    });
    return;
  }

  const newStatus = allowed[parsed.data.action];
  const updateData: Record<string, unknown> = { status: newStatus };

  if (parsed.data.action === "submit_to_verifier" && parsed.data.verifierId) {
    updateData.verifierId = parsed.data.verifierId;
  }
  if (parsed.data.action === "certify") {
    updateData.certifiedAt = new Date();
  }

  await db
    .update(projectsTable)
    .set(updateData)
    .where(eq(projectsTable.id, params.data.id));

  if (parsed.data.comment) {
    const sessionUserId = getSessionUserId(req.cookies?.session);
    if (sessionUserId) {
      await db.insert(commentsTable).values({
        projectId: params.data.id,
        authorId: sessionUserId,
        content: parsed.data.comment,
        commentType: "status_change",
      });
    }
  }

  const full = await getProjectWithUsers(params.data.id);
  if (!full) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  res.json(TransitionProjectResponse.parse(formatProject(full)));
});

export default router;
