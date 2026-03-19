import { db, usersTable, referentialsTable, criteriaTable, projectsTable, evaluationsTable, commentsTable, notificationsTable } from "@workspace/db";
import { hashPassword } from "../routes/auth";
import { eq } from "drizzle-orm";

export async function seedDatabase() {
  const existingUsers = await db.select().from(usersTable);
  if (existingUsers.length > 0) return;

  const [admin] = await db.insert(usersTable).values({
    email: "admin@biodivercity.fr",
    passwordHash: hashPassword("admin123"),
    fullName: "Marie Dupont",
    role: "admin",
    organization: "CIBI",
  }).returning();

  const [evaluator] = await db.insert(usersTable).values({
    email: "evaluateur@biodivercity.fr",
    passwordHash: hashPassword("eval123"),
    fullName: "Pierre Martin",
    role: "evaluator",
    organization: "EcoConseil",
    accreditedUntil: new Date("2027-12-31"),
  }).returning();

  const [evaluator2] = await db.insert(usersTable).values({
    email: "sophie@biodivercity.fr",
    passwordHash: hashPassword("eval123"),
    fullName: "Sophie Bernard",
    role: "evaluator",
    organization: "BioUrb",
    accreditedUntil: new Date("2027-06-30"),
  }).returning();

  const [verifier] = await db.insert(usersTable).values({
    email: "verificateur@biodivercity.fr",
    passwordHash: hashPassword("verif123"),
    fullName: "Jean Lefebvre",
    role: "verifier",
    organization: "AuditVert",
  }).returning();

  const [owner1] = await db.insert(usersTable).values({
    email: "porteur@biodivercity.fr",
    passwordHash: hashPassword("owner123"),
    fullName: "Claire Moreau",
    role: "owner",
    organization: "Bouygues Immobilier",
  }).returning();

  const [owner2] = await db.insert(usersTable).values({
    email: "porteur2@biodivercity.fr",
    passwordHash: hashPassword("owner123"),
    fullName: "Thomas Girard",
    role: "owner",
    organization: "Nexity",
  }).returning();

  const [ref] = await db.insert(referentialsTable).values({
    version: "2024-v1",
    name: "BiodiverCity Construction 2024",
    description: "Referentiel d'evaluation pour les projets de construction neufs et renovations",
    labelType: "construction",
    eligibilityRules: "no_de_and_one_a",
  }).returning();

  const [refLife] = await db.insert(referentialsTable).values({
    version: "2024-v1",
    name: "BiodiverCity Life 2024",
    description: "Referentiel pour les actifs existants en exploitation",
    labelType: "life",
    eligibilityRules: "no_de_and_one_a",
  }).returning();

  const criteriaData = [
    { code: "E1.1", name: "Strategie biodiversite", axisNumber: 1, weight: 1.5, maxPoints: 10, orderIndex: 1, description: "Definition d'une strategie biodiversite coherente avec le contexte du site" },
    { code: "E1.2", name: "Connaissance du site", axisNumber: 1, weight: 1, maxPoints: 10, orderIndex: 2, description: "Diagnostic ecologique initial du site (faune, flore, habitats)" },
    { code: "E1.3", name: "Cahier des charges biodiversite", axisNumber: 1, weight: 1, maxPoints: 10, orderIndex: 3, description: "Integration des enjeux biodiversite dans les cahiers des charges" },
    { code: "E1.4", name: "Diffusion des connaissances", axisNumber: 1, weight: 0.5, maxPoints: 10, orderIndex: 4, description: "Actions de sensibilisation et partage des connaissances" },
    { code: "M2.1", name: "Parti pris ecologique", axisNumber: 2, weight: 1.5, maxPoints: 10, orderIndex: 1, description: "Choix d'amenagement favorables a la biodiversite" },
    { code: "M2.2", name: "Amenagements vegetaux", axisNumber: 2, weight: 1, maxPoints: 10, orderIndex: 2, description: "Conception de strates vegetales diversifiees et adaptees" },
    { code: "M2.3", name: "Gestion ecologique", axisNumber: 2, weight: 1, maxPoints: 10, orderIndex: 3, description: "Plan de gestion ecologique differencie" },
    { code: "M2.4", name: "Refuges et habitats", axisNumber: 2, weight: 1, maxPoints: 10, orderIndex: 4, description: "Installation de nichoirs, hotels a insectes, mares" },
    { code: "B3.1", name: "Preservation des especes", axisNumber: 3, weight: 1.5, maxPoints: 10, orderIndex: 1, description: "Mesures de preservation des especes presentes sur le site" },
    { code: "B3.2", name: "Biotopes utiles", axisNumber: 3, weight: 1, maxPoints: 10, orderIndex: 2, description: "Creation et maintien de biotopes fonctionnels" },
    { code: "B3.3", name: "Connectivite ecologique", axisNumber: 3, weight: 1, maxPoints: 10, orderIndex: 3, description: "Contribution aux corridors ecologiques et trame verte" },
    { code: "U4.1", name: "Services ecosystemiques", axisNumber: 4, weight: 1, maxPoints: 10, orderIndex: 1, description: "Services rendus par la biodiversite aux usagers" },
    { code: "U4.2", name: "Mise en scene du vivant", axisNumber: 4, weight: 1, maxPoints: 10, orderIndex: 2, description: "Integration esthetique et pedagogique de la nature" },
    { code: "U4.3", name: "Bien-etre et biophilie", axisNumber: 4, weight: 1, maxPoints: 10, orderIndex: 3, description: "Contribution au bien-etre des usagers par le contact avec la nature" },
  ];

  await db.insert(criteriaTable).values(
    criteriaData.map((c) => ({ ...c, referentialId: ref.id }))
  );

  const [proj1] = await db.insert(projectsTable).values({
    name: "EcoQuartier Les Jardins de Montsouris",
    description: "Projet de construction d'un ensemble residentiel de 120 logements integrant une demarche biodiversite ambitieuse avec toitures vegetalisees et jardins partages.",
    labelType: "construction",
    status: "evaluating",
    phase: "conception",
    ownerId: owner1.id,
    evaluatorId: evaluator.id,
    referentialId: ref.id,
    location: "Paris 14e",
    surface: 15000,
    submittedAt: new Date("2025-01-15"),
  }).returning();

  const [proj2] = await db.insert(projectsTable).values({
    name: "Tour Biodiversite La Defense",
    description: "Tour de bureaux de 35 etages avec facades vegetalisees et corridors ecologiques integres. Objectif: label BiodiverCity Construction note A.",
    labelType: "construction",
    status: "certified",
    phase: "delivery",
    ownerId: owner2.id,
    evaluatorId: evaluator2.id,
    verifierId: verifier.id,
    referentialId: ref.id,
    location: "La Defense, Puteaux",
    surface: 45000,
    submittedAt: new Date("2024-06-01"),
    certifiedAt: new Date("2025-02-10"),
  }).returning();

  const [proj3] = await db.insert(projectsTable).values({
    name: "Residence Verte Lyon Confluence",
    description: "Programme mixte logements/commerces avec parc urbain de 3000m2 et corridors faunistiques.",
    labelType: "construction",
    status: "submitted",
    ownerId: owner1.id,
    evaluatorId: evaluator.id,
    referentialId: ref.id,
    location: "Lyon 2e",
    surface: 22000,
    submittedAt: new Date("2025-03-01"),
  }).returning();

  const [proj4] = await db.insert(projectsTable).values({
    name: "Campus Vert Nantes",
    description: "Renovation d'un campus universitaire avec renaturation des espaces exterieurs.",
    labelType: "construction",
    status: "draft",
    ownerId: owner2.id,
    referentialId: ref.id,
    location: "Nantes",
    surface: 35000,
  }).returning();

  const [proj5] = await db.insert(projectsTable).values({
    name: "Immeuble Le Phenix - Exploitation",
    description: "Suivi biodiversite d'un immeuble de bureaux certifie en exploitation depuis 2 ans.",
    labelType: "life",
    status: "verification",
    ownerId: owner1.id,
    evaluatorId: evaluator2.id,
    verifierId: verifier.id,
    referentialId: refLife.id,
    location: "Bordeaux",
    surface: 8000,
    submittedAt: new Date("2025-02-01"),
  }).returning();

  const proj1Criteria = await db.select().from(criteriaTable).where(eq(criteriaTable.referentialId, ref.id));
  for (const c of proj1Criteria) {
    const scores: Record<number, number[]> = {
      1: [9, 8, 7, 6],
      2: [8, 7, 8, 7],
      3: [9, 8, 7],
      4: [7, 8, 8],
    };
    const axisScores = scores[c.axisNumber] ?? [7];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 7;
    await db.insert(evaluationsTable).values({
      projectId: proj1.id,
      criterionId: c.id,
      score,
      justification: `Evaluation du critere ${c.code} - Score: ${score}/10`,
      evaluatorId: evaluator.id,
    });
  }

  for (const c of proj1Criteria) {
    const scores: Record<number, number[]> = {
      1: [10, 9, 8, 7],
      2: [9, 9, 8, 8],
      3: [10, 9, 8],
      4: [8, 9, 9],
    };
    const axisScores = scores[c.axisNumber] ?? [8];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 8;
    await db.insert(evaluationsTable).values({
      projectId: proj2.id,
      criterionId: c.id,
      score,
      justification: `Evaluation complete - ${c.code}: ${score}/10`,
      evaluatorId: evaluator2.id,
    });
  }

  await db.insert(commentsTable).values([
    { projectId: proj1.id, authorId: evaluator.id, content: "Dossier bien structure. Les diagnostics ecologiques sont complets. Quelques precisions attendues sur la gestion des eaux pluviales.", commentType: "comment" },
    { projectId: proj1.id, authorId: owner1.id, content: "Merci pour le retour. Les precisions sur la gestion des eaux pluviales ont ete ajoutees au dossier.", commentType: "comment" },
    { projectId: proj2.id, authorId: verifier.id, content: "Audit de conformite realise. Le dossier est conforme aux exigences du referentiel.", commentType: "audit_note" },
    { projectId: proj2.id, authorId: admin.id, content: "Label BiodiverCity Construction delivre - Felicitations!", commentType: "status_change" },
    { projectId: proj3.id, authorId: evaluator.id, content: "Dossier recu. Evaluation en cours de planification.", commentType: "comment" },
  ]);

  await db.insert(notificationsTable).values([
    { userId: evaluator.id, title: "Nouveau dossier assigne", message: "Le projet 'Residence Verte Lyon Confluence' vous a ete assigne pour evaluation.", type: "assignment", projectId: proj3.id, projectName: proj3.name },
    { userId: owner1.id, title: "Evaluation en cours", message: "L'evaluation de votre projet 'EcoQuartier Les Jardins de Montsouris' est en cours.", type: "status_change", projectId: proj1.id, projectName: proj1.name },
    { userId: admin.id, title: "Projet certifie", message: "Le projet 'Tour Biodiversite La Defense' a obtenu le label BiodiverCity.", type: "status_change", projectId: proj2.id, projectName: proj2.name },
    { userId: owner2.id, title: "Label obtenu", message: "Felicitations! Votre projet 'Tour Biodiversite La Defense' a obtenu le label BiodiverCity Construction.", type: "status_change", projectId: proj2.id, projectName: proj2.name },
  ]);

  console.log("Database seeded successfully with demo data");
}
