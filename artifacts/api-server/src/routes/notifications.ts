import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, notificationsTable } from "@workspace/db";
import {
  ListNotificationsQueryParams,
  ListNotificationsResponse,
  MarkNotificationReadParams,
} from "@workspace/api-zod";
import { getSessionUserId } from "./auth";

const router: IRouter = Router();

router.get("/notifications", async (req, res): Promise<void> => {
  const sessionUserId = getSessionUserId(req.cookies?.session);
  if (!sessionUserId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const query = ListNotificationsQueryParams.safeParse(req.query);
  const conditions = [eq(notificationsTable.userId, sessionUserId)];

  if (query.success && query.data.unreadOnly) {
    conditions.push(eq(notificationsTable.read, false));
  }

  const notifs = await db
    .select()
    .from(notificationsTable)
    .where(and(...conditions))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);

  res.json(
    ListNotificationsResponse.parse(
      notifs.map((n) => ({
        id: n.id,
        userId: n.userId,
        title: n.title,
        message: n.message,
        type: n.type,
        projectId: n.projectId,
        projectName: n.projectName,
        read: n.read,
        createdAt: n.createdAt,
      }))
    )
  );
});

router.post("/notifications/:id/read", async (req, res): Promise<void> => {
  const params = MarkNotificationReadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(eq(notificationsTable.id, params.data.id));

  res.json({ success: true });
});

router.post("/notifications/read-all", async (req, res): Promise<void> => {
  const sessionUserId = getSessionUserId(req.cookies?.session);
  if (!sessionUserId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(eq(notificationsTable.userId, sessionUserId));

  res.json({ success: true });
});

export default router;
