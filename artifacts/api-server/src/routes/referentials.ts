import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, referentialsTable, criteriaTable } from "@workspace/db";
import {
  ListReferentialsResponse,
  GetReferentialParams,
  GetReferentialResponse,
  CreateCriterionParams,
  CreateCriterionBody,
  UpdateCriterionParams,
  UpdateCriterionBody,
  UpdateCriterionResponse,
  DeleteCriterionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const AXIS_NAMES: Record<number, string> = {
  1: "Engagement",
  2: "Moyens mis en oeuvre / Projet",
  3: "Benefices ecologiques",
  4: "Benefices pour les usagers",
};

router.get("/referentials", async (_req, res): Promise<void> => {
  const refs = await db
    .select()
    .from(referentialsTable)
    .orderBy(desc(referentialsTable.createdAt));

  res.json(
    ListReferentialsResponse.parse(
      refs.map((r) => ({
        id: r.id,
        version: r.version,
        name: r.name,
        description: r.description,
        labelType: r.labelType,
        active: r.active,
        eligibilityRules: r.eligibilityRules,
        createdAt: r.createdAt,
      }))
    )
  );
});

router.post("/referentials", async (req, res): Promise<void> => {
  const { version, name, description, labelType, eligibilityRules } = req.body;

  if (!version || !name || !labelType) {
    res.status(400).json({ error: "version, name, and labelType are required" });
    return;
  }

  const [ref] = await db
    .insert(referentialsTable)
    .values({
      version,
      name,
      description: description ?? null,
      labelType,
      eligibilityRules: eligibilityRules ?? "no_de_and_one_a",
    })
    .returning();

  res.status(201).json({
    id: ref.id,
    version: ref.version,
    name: ref.name,
    description: ref.description,
    labelType: ref.labelType,
    active: ref.active,
    eligibilityRules: ref.eligibilityRules,
    createdAt: ref.createdAt,
  });
});

router.get("/referentials/:id", async (req, res): Promise<void> => {
  const params = GetReferentialParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [ref] = await db
    .select()
    .from(referentialsTable)
    .where(eq(referentialsTable.id, params.data.id));

  if (!ref) {
    res.status(404).json({ error: "Referential not found" });
    return;
  }

  const criteria = await db
    .select()
    .from(criteriaTable)
    .where(eq(criteriaTable.referentialId, ref.id))
    .orderBy(criteriaTable.axisNumber, criteriaTable.orderIndex);

  const axesMap = new Map<number, typeof criteria>();
  for (const c of criteria) {
    if (!axesMap.has(c.axisNumber)) {
      axesMap.set(c.axisNumber, []);
    }
    axesMap.get(c.axisNumber)!.push(c);
  }

  const axes = [1, 2, 3, 4].map((num) => ({
    number: num,
    name: AXIS_NAMES[num],
    description: null,
    criteria: (axesMap.get(num) ?? []).map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      description: c.description,
      axisNumber: c.axisNumber,
      weight: c.weight,
      maxPoints: c.maxPoints,
      requiredProofs: c.requiredProofs,
      orderIndex: c.orderIndex,
    })),
  }));

  res.json(
    GetReferentialResponse.parse({
      id: ref.id,
      version: ref.version,
      name: ref.name,
      description: ref.description,
      labelType: ref.labelType,
      active: ref.active,
      eligibilityRules: ref.eligibilityRules,
      createdAt: ref.createdAt,
      axes,
    })
  );
});

router.post("/referentials/:id/criteria", async (req, res): Promise<void> => {
  const params = CreateCriterionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateCriterionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [criterion] = await db
    .insert(criteriaTable)
    .values({
      referentialId: params.data.id,
      code: parsed.data.code,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      axisNumber: parsed.data.axisNumber,
      weight: parsed.data.weight,
      maxPoints: parsed.data.maxPoints,
      requiredProofs: parsed.data.requiredProofs ?? null,
      orderIndex: parsed.data.orderIndex ?? 0,
    })
    .returning();

  res.status(201).json({
    id: criterion.id,
    code: criterion.code,
    name: criterion.name,
    description: criterion.description,
    axisNumber: criterion.axisNumber,
    weight: criterion.weight,
    maxPoints: criterion.maxPoints,
    requiredProofs: criterion.requiredProofs,
    orderIndex: criterion.orderIndex,
  });
});

router.patch("/criteria/:id", async (req, res): Promise<void> => {
  const params = UpdateCriterionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateCriterionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.name) updateData.name = parsed.data.name;
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
  if (parsed.data.weight !== undefined) updateData.weight = parsed.data.weight;
  if (parsed.data.maxPoints !== undefined) updateData.maxPoints = parsed.data.maxPoints;
  if (parsed.data.requiredProofs !== undefined) updateData.requiredProofs = parsed.data.requiredProofs;
  if (parsed.data.orderIndex !== undefined) updateData.orderIndex = parsed.data.orderIndex;

  const [criterion] = await db
    .update(criteriaTable)
    .set(updateData)
    .where(eq(criteriaTable.id, params.data.id))
    .returning();

  if (!criterion) {
    res.status(404).json({ error: "Criterion not found" });
    return;
  }

  res.json(
    UpdateCriterionResponse.parse({
      id: criterion.id,
      code: criterion.code,
      name: criterion.name,
      description: criterion.description,
      axisNumber: criterion.axisNumber,
      weight: criterion.weight,
      maxPoints: criterion.maxPoints,
      requiredProofs: criterion.requiredProofs,
      orderIndex: criterion.orderIndex,
    })
  );
});

router.delete("/criteria/:id", async (req, res): Promise<void> => {
  const params = DeleteCriterionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(criteriaTable)
    .where(eq(criteriaTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Criterion not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
