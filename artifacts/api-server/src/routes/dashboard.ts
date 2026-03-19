import { Router, type IRouter } from "express";
import { eq, sql, count } from "drizzle-orm";
import { db, projectsTable, usersTable, evaluationsTable, criteriaTable } from "@workspace/db";
import {
  GetDashboardStatsResponse,
  GetPipelineStatsResponse,
  GetGradeDistributionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const AXIS_NAMES: Record<number, string> = {
  1: "Engagement",
  2: "Moyens mis en oeuvre / Projet",
  3: "Benefices ecologiques",
  4: "Benefices pour les usagers",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  submitted: "Soumis",
  evaluating: "En evaluation",
  correction: "En correction",
  verification: "En verification",
  audited: "Audite",
  certified: "Certifie",
  refused: "Refuse",
  expired: "Expire",
};

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const projects = await db.select().from(projectsTable);

  const totalProjects = projects.length;
  const certifiedProjects = projects.filter((p) => p.status === "certified").length;
  const pendingProjects = projects.filter(
    (p) => !["certified", "refused", "expired", "draft"].includes(p.status)
  ).length;

  const evaluators = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.role, "evaluator"));
  const activeEvaluators = evaluators.filter((e) => e.active).length;

  const certifiedWithDates = projects.filter(
    (p) => p.status === "certified" && p.submittedAt && p.certifiedAt
  );
  let averageCycleDays = 0;
  if (certifiedWithDates.length > 0) {
    const totalDays = certifiedWithDates.reduce((sum, p) => {
      const diff = p.certifiedAt!.getTime() - p.submittedAt!.getTime();
      return sum + diff / (1000 * 60 * 60 * 24);
    }, 0);
    averageCycleDays = Math.round(totalDays / certifiedWithDates.length);
  }

  const projectsByLabel = {
    construction: projects.filter((p) => p.labelType === "construction").length,
    life: projects.filter((p) => p.labelType === "life").length,
    ready: projects.filter((p) => p.labelType === "ready").length,
  };

  res.json(
    GetDashboardStatsResponse.parse({
      totalProjects,
      certifiedProjects,
      pendingProjects,
      activeEvaluators,
      averageCycleDays,
      projectsByLabel,
    })
  );
});

router.get("/dashboard/pipeline", async (_req, res): Promise<void> => {
  const statuses = [
    "draft",
    "submitted",
    "evaluating",
    "correction",
    "verification",
    "audited",
    "certified",
    "refused",
    "expired",
  ];

  const projects = await db.select().from(projectsTable);
  const statusCounts = new Map<string, number>();
  for (const p of projects) {
    statusCounts.set(p.status, (statusCounts.get(p.status) ?? 0) + 1);
  }

  const pipeline = statuses.map((s) => ({
    status: s,
    count: statusCounts.get(s) ?? 0,
    label: STATUS_LABELS[s] ?? s,
  }));

  res.json(GetPipelineStatsResponse.parse(pipeline));
});

router.get("/dashboard/grade-distribution", async (_req, res): Promise<void> => {
  const certifiedProjects = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.status, "certified"));

  const distribution = [1, 2, 3, 4].map((axisNum) => ({
    axisNumber: axisNum,
    axisName: AXIS_NAMES[axisNum],
    gradeA: 0,
    gradeB: 0,
    gradeC: 0,
    gradeD: 0,
    gradeE: 0,
  }));

  for (const project of certifiedProjects) {
    if (!project.referentialId) continue;

    const criteria = await db
      .select()
      .from(criteriaTable)
      .where(eq(criteriaTable.referentialId, project.referentialId));

    const evals = await db
      .select()
      .from(evaluationsTable)
      .where(eq(evaluationsTable.projectId, project.id));

    const evalMap = new Map<number, number>();
    for (const e of evals) {
      if (e.score !== null) evalMap.set(e.criterionId, e.score);
    }

    for (const axisNum of [1, 2, 3, 4]) {
      const axisCriteria = criteria.filter((c) => c.axisNumber === axisNum);
      let total = 0;
      let max = 0;
      for (const c of axisCriteria) {
        max += c.maxPoints * c.weight;
        const score = evalMap.get(c.id);
        if (score !== undefined) total += score * c.weight;
      }
      const pct = max > 0 ? (total / max) * 100 : 0;
      const grade = pct >= 80 ? "A" : pct >= 60 ? "B" : pct >= 40 ? "C" : pct >= 20 ? "D" : "E";
      const dist = distribution.find((d) => d.axisNumber === axisNum)!;
      if (grade === "A") dist.gradeA++;
      else if (grade === "B") dist.gradeB++;
      else if (grade === "C") dist.gradeC++;
      else if (grade === "D") dist.gradeD++;
      else dist.gradeE++;
    }
  }

  res.json(GetGradeDistributionResponse.parse(distribution));
});

export default router;
