import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, evaluationsTable, criteriaTable, projectsTable, usersTable } from "@workspace/db";
import {
  GetProjectEvaluationsParams,
  GetProjectEvaluationsResponse,
  SaveEvaluationParams,
  SaveEvaluationBody,
  SaveEvaluationResponse,
  GetProjectScoringParams,
  GetProjectScoringQueryParams,
  GetProjectScoringResponse,
} from "@workspace/api-zod";
import { getSessionUserId } from "./auth";

const router: IRouter = Router();

const AXIS_NAMES: Record<number, string> = {
  1: "Engagement",
  2: "Moyens mis en œuvre",
  3: "Bénéfices écologiques",
  4: "Bénéfices pour les usagers",
};

function percentageToGrade(pct: number): string {
  if (pct >= 80) return "A";
  if (pct >= 60) return "B";
  if (pct >= 40) return "C";
  if (pct >= 20) return "D";
  return "E";
}

router.get("/projects/:id/evaluations", async (req, res): Promise<void> => {
  const params = GetProjectEvaluationsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, params.data.id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const refId = project.referentialId;
  if (!refId) {
    res.json([]);
    return;
  }

  const criteria = await db
    .select()
    .from(criteriaTable)
    .where(eq(criteriaTable.referentialId, refId))
    .orderBy(criteriaTable.axisNumber, criteriaTable.orderIndex);

  const evals = await db
    .select({
      eval: evaluationsTable,
      evaluatorName: usersTable.fullName,
    })
    .from(evaluationsTable)
    .leftJoin(usersTable, eq(evaluationsTable.evaluatorId, usersTable.id))
    .where(eq(evaluationsTable.projectId, params.data.id));

  const evalMap = new Map<number, (typeof evals)[0]>();
  for (const e of evals) {
    evalMap.set(e.eval.criterionId, e);
  }

  const result = criteria.map((c) => {
    const ev = evalMap.get(c.id);
    return {
      id: ev?.eval.id ?? 0,
      projectId: params.data.id,
      criterionId: c.id,
      criterionCode: c.code,
      criterionName: c.name,
      axisNumber: c.axisNumber,
      score: ev?.eval.score ?? null,
      maxPoints: c.maxPoints,
      justification: ev?.eval.justification ?? null,
      evaluatorId: ev?.eval.evaluatorId ?? null,
      evaluatorName: ev?.evaluatorName ?? null,
      updatedAt: ev?.eval.updatedAt ?? new Date(),
    };
  });

  res.json(GetProjectEvaluationsResponse.parse(result));
});

router.post("/projects/:id/evaluations", async (req, res): Promise<void> => {
  const params = SaveEvaluationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = SaveEvaluationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const sessionUserId = getSessionUserId(req.cookies?.session);

  // Validate that score is within [0, criterion.maxPoints]
  const [criterionForCheck] = await db
    .select()
    .from(criteriaTable)
    .where(eq(criteriaTable.id, parsed.data.criterionId));
  if (!criterionForCheck) {
    res.status(404).json({ error: "Critère introuvable" });
    return;
  }
  if (parsed.data.score !== null && parsed.data.score !== undefined) {
    if (parsed.data.score < 0 || parsed.data.score > criterionForCheck.maxPoints) {
      res.status(400).json({
        error: `La note doit être comprise entre 0 et ${criterionForCheck.maxPoints} pour le critère ${criterionForCheck.code}`,
      });
      return;
    }
  }

  const [existing] = await db
    .select()
    .from(evaluationsTable)
    .where(
      and(
        eq(evaluationsTable.projectId, params.data.id),
        eq(evaluationsTable.criterionId, parsed.data.criterionId)
      )
    );

  let evaluation;
  if (existing) {
    [evaluation] = await db
      .update(evaluationsTable)
      .set({
        score: parsed.data.score,
        justification: parsed.data.justification ?? null,
        evaluatorId: sessionUserId,
      })
      .where(eq(evaluationsTable.id, existing.id))
      .returning();
  } else {
    [evaluation] = await db
      .insert(evaluationsTable)
      .values({
        projectId: params.data.id,
        criterionId: parsed.data.criterionId,
        score: parsed.data.score,
        justification: parsed.data.justification ?? null,
        evaluatorId: sessionUserId,
      })
      .returning();
  }

  const [criterion] = await db
    .select()
    .from(criteriaTable)
    .where(eq(criteriaTable.id, parsed.data.criterionId));

  res.json(
    SaveEvaluationResponse.parse({
      id: evaluation.id,
      projectId: evaluation.projectId,
      criterionId: evaluation.criterionId,
      criterionCode: criterion?.code ?? "",
      criterionName: criterion?.name ?? "",
      axisNumber: criterion?.axisNumber ?? 1,
      score: evaluation.score,
      maxPoints: criterion?.maxPoints ?? 10,
      justification: evaluation.justification,
      evaluatorId: evaluation.evaluatorId,
      evaluatorName: null,
      updatedAt: evaluation.updatedAt,
    })
  );
});

router.get("/projects/:id/scoring", async (req, res): Promise<void> => {
  const params = GetProjectScoringParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, params.data.id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const refId = project.referentialId;
  if (!refId) {
    res.json(
      GetProjectScoringResponse.parse({
        projectId: params.data.id,
        axes: [1, 2, 3, 4].map((n) => ({
          axisNumber: n,
          axisName: AXIS_NAMES[n],
          totalPoints: 0,
          maxPoints: 0,
          percentage: 0,
          grade: "-",
          criteriaCount: 0,
          evaluatedCount: 0,
        })),
        eligible: false,
        eligibilityDetails: "Aucun referentiel associe",
        completionPercent: 0,
      })
    );
    return;
  }

  const criteria = await db
    .select()
    .from(criteriaTable)
    .where(eq(criteriaTable.referentialId, refId));

  const evals = await db
    .select()
    .from(evaluationsTable)
    .where(eq(evaluationsTable.projectId, params.data.id));

  const evalMap = new Map<number, number>();
  for (const e of evals) {
    if (e.score !== null) {
      evalMap.set(e.criterionId, e.score);
    }
  }

  const axisData = new Map<number, { total: number; max: number; count: number; evaluated: number }>();
  for (const num of [1, 2, 3, 4]) {
    axisData.set(num, { total: 0, max: 0, count: 0, evaluated: 0 });
  }

  for (const c of criteria) {
    const axis = axisData.get(c.axisNumber)!;
    axis.count++;
    axis.max += c.maxPoints * c.weight;
    const score = evalMap.get(c.id);
    if (score !== undefined) {
      axis.evaluated++;
      axis.total += score * c.weight;
    }
  }

  const axes = [1, 2, 3, 4].map((num) => {
    const data = axisData.get(num)!;
    const pct = data.max > 0 ? (data.total / data.max) * 100 : 0;
    return {
      axisNumber: num,
      axisName: AXIS_NAMES[num],
      totalPoints: Math.round(data.total * 100) / 100,
      maxPoints: Math.round(data.max * 100) / 100,
      percentage: Math.round(pct * 10) / 10,
      grade: data.count > 0 ? percentageToGrade(pct) : "-",
      criteriaCount: data.count,
      evaluatedCount: data.evaluated,
    };
  });

  const totalCriteria = criteria.length;
  const evaluatedCriteria = evals.filter((e) => e.score !== null).length;
  const completionPercent = totalCriteria > 0 ? Math.round((evaluatedCriteria / totalCriteria) * 100) : 0;

  const hasDE = axes.some((a) => a.grade === "D" || a.grade === "E");
  const hasA = axes.some((a) => a.grade === "A");
  const eligible = !hasDE && hasA && completionPercent === 100;

  let eligibilityDetails = "";
  if (completionPercent < 100) {
    eligibilityDetails = `Evaluation incomplete (${completionPercent}%)`;
  } else if (hasDE) {
    eligibilityDetails = "Contient une note D ou E - non eligible";
  } else if (!hasA) {
    eligibilityDetails = "Aucune note A - au moins un A requis";
  } else {
    eligibilityDetails = "Eligible au label BiodiverCity";
  }

  res.json(
    GetProjectScoringResponse.parse({
      projectId: params.data.id,
      axes,
      eligible,
      eligibilityDetails,
      completionPercent,
    })
  );
});

export default router;
