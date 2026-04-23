import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, documentsTable, usersTable } from "@workspace/db";
import {
  ListProjectDocumentsParams,
  ListProjectDocumentsResponse,
  UploadDocumentParams,
  UploadDocumentBody,
  DeleteDocumentParams,
} from "@workspace/api-zod";
import { getSessionUserId, canAccessProject } from "./auth";
import { objectStorageService } from "./storage";

const router: IRouter = Router();

router.post("/projects/:id/documents/confirm-upload", async (req, res): Promise<void> => {
  const sessionUserId = getSessionUserId(req.cookies?.session);
  if (!sessionUserId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const projectId = parseInt(req.params.id);
  if (isNaN(projectId)) { res.status(400).json({ error: "Invalid id" }); return; }
  if (!(await canAccessProject(sessionUserId, projectId))) { res.status(403).json({ error: "Forbidden" }); return; }

  const { uploadURL, fileName, fileType, fileSize, category, criterionId } = req.body || {};
  if (!uploadURL || !fileName) { res.status(400).json({ error: "uploadURL and fileName required" }); return; }

  const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);

  const [doc] = await db.insert(documentsTable).values({
    projectId,
    criterionId: criterionId ?? null,
    fileName: String(fileName),
    fileType: String(fileType ?? "application/octet-stream"),
    fileSize: Number(fileSize ?? 0),
    category: String(category ?? "proof"),
    storagePath: objectPath,
    uploadedById: sessionUserId,
  }).returning();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, sessionUserId));
  res.status(201).json({
    id: doc.id, projectId: doc.projectId, criterionId: doc.criterionId,
    fileName: doc.fileName, fileType: doc.fileType, fileSize: doc.fileSize,
    category: doc.category, storagePath: doc.storagePath,
    uploadedById: doc.uploadedById, uploadedByName: user?.fullName ?? "Unknown",
    createdAt: doc.createdAt,
  });
});

router.get("/documents/:id/download", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req.cookies?.session);
  if (!userId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const id = parseInt(req.params.id);
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) { res.status(404).json({ error: "Not found" }); return; }
  if (!(await canAccessProject(userId, doc.projectId))) { res.status(403).json({ error: "Forbidden" }); return; }
  if (!doc.storagePath) {
    res.status(400).json({ error: "Document has no storage path" });
    return;
  }
  try {
    const file = await objectStorageService.getObjectEntityFile(doc.storagePath);
    const [meta] = await file.getMetadata();
    res.set({
      "Content-Type": meta.contentType || doc.fileType,
      "Content-Disposition": `inline; filename="${doc.fileName}"`,
      "Cache-Control": "private, max-age=3600",
    });
    file.createReadStream().pipe(res);
  } catch (e) {
    res.status(404).json({ error: "File not found in storage" });
  }
});

router.get("/projects/:id/documents", async (req, res): Promise<void> => {
  const params = ListProjectDocumentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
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

  res.json(
    ListProjectDocumentsResponse.parse(
      docs.map((d) => ({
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
      }))
    )
  );
});

router.post("/projects/:id/documents", async (req, res): Promise<void> => {
  const params = UploadDocumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UploadDocumentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const sessionUserId = getSessionUserId(req.cookies?.session);
  if (!sessionUserId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [doc] = await db
    .insert(documentsTable)
    .values({
      projectId: params.data.id,
      criterionId: parsed.data.criterionId ?? null,
      fileName: parsed.data.fileName,
      fileType: parsed.data.fileType,
      fileSize: parsed.data.fileSize,
      category: parsed.data.category,
      content: parsed.data.content ?? null,
      uploadedById: sessionUserId,
    })
    .returning();

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, sessionUserId));

  res.status(201).json({
    id: doc.id,
    projectId: doc.projectId,
    criterionId: doc.criterionId,
    fileName: doc.fileName,
    fileType: doc.fileType,
    fileSize: doc.fileSize,
    category: doc.category,
    uploadedById: doc.uploadedById,
    uploadedByName: user?.fullName ?? "Unknown",
    createdAt: doc.createdAt,
  });
});

router.delete("/documents/:id", async (req, res): Promise<void> => {
  const params = DeleteDocumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(documentsTable)
    .where(eq(documentsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Document not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
