import { Router, type IRouter } from "express";
import { db, chatMessagesTable, usersTable, projectsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { getSessionUserId, canAccessProject } from "./auth";
import { sendNotification } from "../lib/notifier";

const router: IRouter = Router();

router.get("/projects/:id/chat", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req.cookies?.session);
  if (!userId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const projectId = parseInt(req.params.id);
  if (isNaN(projectId)) { res.status(400).json({ error: "Invalid id" }); return; }
  if (!(await canAccessProject(userId, projectId))) { res.status(403).json({ error: "Forbidden" }); return; }

  const rows = await db
    .select({
      id: chatMessagesTable.id,
      projectId: chatMessagesTable.projectId,
      authorId: chatMessagesTable.authorId,
      authorName: usersTable.fullName,
      authorRole: usersTable.role,
      content: chatMessagesTable.content,
      createdAt: chatMessagesTable.createdAt,
    })
    .from(chatMessagesTable)
    .innerJoin(usersTable, eq(chatMessagesTable.authorId, usersTable.id))
    .where(eq(chatMessagesTable.projectId, projectId))
    .orderBy(asc(chatMessagesTable.createdAt));

  res.json(rows);
});

router.post("/projects/:id/chat", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req.cookies?.session);
  if (!userId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const projectId = parseInt(req.params.id);
  if (isNaN(projectId)) { res.status(400).json({ error: "Invalid id" }); return; }
  if (!(await canAccessProject(userId, projectId))) { res.status(403).json({ error: "Forbidden" }); return; }
  const content = (req.body?.content || "").toString().trim();
  if (!content) { res.status(400).json({ error: "Content required" }); return; }

  const [msg] = await db.insert(chatMessagesTable).values({
    projectId, authorId: userId, content,
  }).returning();

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (project) {
    const recipients = [project.ownerId, project.amoId, project.evaluatorId, project.verifierId]
      .filter((id): id is number => typeof id === "number" && id !== userId);
    const uniq = Array.from(new Set(recipients));
    for (const rid of uniq) {
      sendNotification(rid, {
        title: "Nouveau message",
        message: `Un nouveau message a été ajouté au projet "${project.name}".`,
        type: "chat",
        projectId, projectName: project.name,
      }).catch(() => {});
    }
  }

  res.status(201).json(msg);
});

export default router;
