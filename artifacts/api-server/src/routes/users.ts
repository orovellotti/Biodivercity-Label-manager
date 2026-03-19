import { Router, type IRouter } from "express";
import { eq, ilike, and } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  ListUsersQueryParams,
  ListUsersResponse,
  CreateUserBody,
  GetUserParams,
  GetUserResponse,
  UpdateUserParams,
  UpdateUserBody,
  UpdateUserResponse,
} from "@workspace/api-zod";
import { hashPassword, getSessionUserId } from "./auth";

const router: IRouter = Router();

router.get("/users", async (req, res): Promise<void> => {
  const query = ListUsersQueryParams.safeParse(req.query);
  const conditions = [];

  if (query.success && query.data.role) {
    conditions.push(eq(usersTable.role, query.data.role));
  }
  if (query.success && query.data.search) {
    conditions.push(ilike(usersTable.fullName, `%${query.data.search}%`));
  }

  const users = await db
    .select()
    .from(usersTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(usersTable.fullName);

  res.json(
    ListUsersResponse.parse(
      users.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        organization: u.organization,
        accreditedUntil: u.accreditedUntil ?? null,
        active: u.active,
        createdAt: u.createdAt,
      }))
    )
  );
});

router.post("/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db
    .insert(usersTable)
    .values({
      email: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password),
      fullName: parsed.data.fullName,
      role: parsed.data.role,
      organization: parsed.data.organization ?? null,
      accreditedUntil: parsed.data.accreditedUntil
        ? new Date(parsed.data.accreditedUntil)
        : null,
    })
    .returning();

  res.status(201).json(
    GetUserResponse.parse({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organization: user.organization,
      accreditedUntil: user.accreditedUntil ?? null,
      active: user.active,
      createdAt: user.createdAt,
    })
  );
});

router.get("/users/:id", async (req, res): Promise<void> => {
  const params = GetUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, params.data.id));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(
    GetUserResponse.parse({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organization: user.organization,
      accreditedUntil: user.accreditedUntil ?? null,
      active: user.active,
      createdAt: user.createdAt,
    })
  );
});

router.patch("/users/:id", async (req, res): Promise<void> => {
  const params = UpdateUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.fullName) updateData.fullName = parsed.data.fullName;
  if (parsed.data.role) updateData.role = parsed.data.role;
  if (parsed.data.organization !== undefined) updateData.organization = parsed.data.organization;
  if (parsed.data.accreditedUntil) updateData.accreditedUntil = new Date(parsed.data.accreditedUntil);
  if (parsed.data.active !== undefined) updateData.active = parsed.data.active;

  const [user] = await db
    .update(usersTable)
    .set(updateData)
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(
    UpdateUserResponse.parse({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organization: user.organization,
      accreditedUntil: user.accreditedUntil ?? null,
      active: user.active,
      createdAt: user.createdAt,
    })
  );
});

export default router;
