import { Router, type IRouter } from "express";
import { db, emailTemplatesTable, emailLogTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { getSessionUserId } from "./auth";

const router: IRouter = Router();

async function requireAdmin(req: any, res: any): Promise<number | null> {
  const userId = getSessionUserId(req.cookies?.session);
  if (!userId) { res.status(401).json({ error: "Not authenticated" }); return null; }
  const [u] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!u || u.role !== "admin") { res.status(403).json({ error: "Admin only" }); return null; }
  return userId;
}

router.get("/email-templates", async (req, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;
  const rows = await db.select().from(emailTemplatesTable).orderBy(emailTemplatesTable.code);
  res.json(rows);
});

router.patch("/email-templates/:id", async (req, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;
  const id = parseInt(req.params.id);
  const data: any = {};
  if (typeof req.body?.subject === "string") data.subject = req.body.subject;
  if (typeof req.body?.body === "string") data.body = req.body.body;
  if (typeof req.body?.name === "string") data.name = req.body.name;
  if (typeof req.body?.description === "string") data.description = req.body.description;
  await db.update(emailTemplatesTable).set(data).where(eq(emailTemplatesTable.id, id));
  const [updated] = await db.select().from(emailTemplatesTable).where(eq(emailTemplatesTable.id, id));
  res.json(updated);
});

router.get("/email-log", async (req, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;
  const rows = await db.select().from(emailLogTable).orderBy(desc(emailLogTable.sentAt)).limit(100);
  res.json(rows);
});

export default router;
