import { Router, type IRouter, type Request } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, projectsTable } from "@workspace/db";
import { LoginBody, LoginResponse, GetMeResponse } from "@workspace/api-zod";
import crypto from "crypto";

export async function getSessionUser(req: Request) {
  const userId = getSessionUserId(req.cookies?.session);
  if (!userId) return null;
  const [u] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  return u ?? null;
}

export async function canAccessProject(userId: number, projectId: number): Promise<boolean> {
  const [u] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!u) return false;
  if (u.role === "admin") return true;
  const [p] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!p) return false;
  return (
    p.ownerId === userId ||
    p.evaluatorId === userId ||
    p.verifierId === userId ||
    p.amoId === userId
  );
}

const router: IRouter = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

const sessions = new Map<string, number>();

export function getSessionUserId(sessionId: string | undefined): number | null {
  if (!sessionId) return null;
  return sessions.get(sessionId) ?? null;
}

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, parsed.data.email));

  if (!user || user.passwordHash !== hashPassword(parsed.data.password)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const sessionId = crypto.randomBytes(32).toString("hex");
  sessions.set(sessionId, user.id);

  res.cookie("session", sessionId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json(
    LoginResponse.parse({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organization: user.organization,
      accreditedUntil: user.accreditedUntil ?? null,
    })
  );
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const sessionId = req.cookies?.session;
  const userId = getSessionUserId(sessionId);

  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  res.json(
    GetMeResponse.parse({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organization: user.organization,
      accreditedUntil: user.accreditedUntil ?? null,
    })
  );
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  const sessionId = req.cookies?.session;
  if (sessionId) {
    sessions.delete(sessionId);
  }
  res.clearCookie("session");
  res.json({ success: true });
});

export { hashPassword };
export default router;
