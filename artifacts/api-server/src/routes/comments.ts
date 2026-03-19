import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, commentsTable, usersTable } from "@workspace/db";
import {
  ListProjectCommentsParams,
  ListProjectCommentsResponse,
  AddCommentParams,
  AddCommentBody,
} from "@workspace/api-zod";
import { getSessionUserId } from "./auth";

const router: IRouter = Router();

router.get("/projects/:id/comments", async (req, res): Promise<void> => {
  const params = ListProjectCommentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const comments = await db
    .select({
      comment: commentsTable,
      authorName: usersTable.fullName,
      authorRole: usersTable.role,
    })
    .from(commentsTable)
    .innerJoin(usersTable, eq(commentsTable.authorId, usersTable.id))
    .where(eq(commentsTable.projectId, params.data.id))
    .orderBy(desc(commentsTable.createdAt));

  res.json(
    ListProjectCommentsResponse.parse(
      comments.map((c) => ({
        id: c.comment.id,
        projectId: c.comment.projectId,
        authorId: c.comment.authorId,
        authorName: c.authorName,
        authorRole: c.authorRole,
        content: c.comment.content,
        commentType: c.comment.commentType,
        createdAt: c.comment.createdAt,
      }))
    )
  );
});

router.post("/projects/:id/comments", async (req, res): Promise<void> => {
  const params = AddCommentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AddCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const sessionUserId = getSessionUserId(req.cookies?.session);
  if (!sessionUserId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [comment] = await db
    .insert(commentsTable)
    .values({
      projectId: params.data.id,
      authorId: sessionUserId,
      content: parsed.data.content,
      commentType: parsed.data.commentType,
    })
    .returning();

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, sessionUserId));

  res.status(201).json({
    id: comment.id,
    projectId: comment.projectId,
    authorId: comment.authorId,
    authorName: user?.fullName ?? "Unknown",
    authorRole: user?.role ?? "owner",
    content: comment.content,
    commentType: comment.commentType,
    createdAt: comment.createdAt,
  });
});

export default router;
