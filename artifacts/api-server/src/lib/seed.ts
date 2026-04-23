import { db, usersTable, referentialsTable, criteriaTable, projectsTable, evaluationsTable, commentsTable, notificationsTable, emailTemplatesTable, chatMessagesTable } from "@workspace/db";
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
    organization: "Elan Écologie",
    accreditedUntil: new Date("2027-12-31"),
  }).returning();

  const [evaluator2] = await db.insert(usersTable).values({
    email: "sophie@biodivercity.fr",
    passwordHash: hashPassword("eval123"),
    fullName: "Sophie Bernard",
    role: "evaluator",
    organization: "BioUrb Conseil",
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
    organization: "Linkcity Nord-Est",
  }).returning();

  const [owner2] = await db.insert(usersTable).values({
    email: "porteur2@biodivercity.fr",
    passwordHash: hashPassword("owner123"),
    fullName: "Thomas Girard",
    role: "owner",
    organization: "Altarea",
  }).returning();

  const [owner3] = await db.insert(usersTable).values({
    email: "porteur3@biodivercity.fr",
    passwordHash: hashPassword("owner123"),
    fullName: "Laurent Dubois",
    role: "owner",
    organization: "Bouygues Immobilier",
  }).returning();

  const [amo1] = await db.insert(usersTable).values({
    email: "amo@biodivercity.fr",
    passwordHash: hashPassword("amo123"),
    fullName: "Camille Rousseau",
    role: "amo",
    organization: "Elan AMO Biodiversité",
  }).returning();

  const [amo2] = await db.insert(usersTable).values({
    email: "amo2@biodivercity.fr",
    passwordHash: hashPassword("amo123"),
    fullName: "Antoine Lefèvre",
    role: "amo",
    organization: "Greenaffair",
  }).returning();

  const [stakeholder1] = await db.insert(usersTable).values({
    email: "paysagiste@biodivercity.fr",
    passwordHash: hashPassword("guest123"),
    fullName: "Élise Bonnet",
    role: "stakeholder",
    organization: "Atelier Paysages & Co",
  }).returning();

  const [ref] = await db.insert(referentialsTable).values({
    version: "2024-v1",
    name: "BiodiverCity Construction 2024",
    description: "Référentiel d'évaluation pour les projets de construction neufs et rénovations lourdes. Basé sur 4 axes : Engagement, Moyens mis en œuvre, Bénéfices écologiques, Bénéfices pour les usagers.",
    labelType: "construction",
    eligibilityRules: "no_de_and_one_a",
  }).returning();

  const [refLife] = await db.insert(referentialsTable).values({
    version: "2024-v1",
    name: "BiodiverCity Life 2024",
    description: "Référentiel pour les actifs existants en exploitation. Évalue la gestion durable de la biodiversité sur les sites en fonctionnement.",
    labelType: "life",
    eligibilityRules: "no_de_and_one_a",
  }).returning();

  const criteriaData = [
    { code: "E1.1", name: "Stratégie biodiversité", axisNumber: 1, weight: 1.5, maxPoints: 10, orderIndex: 1, description: "Définition d'une stratégie biodiversité cohérente avec le contexte du site" },
    { code: "E1.2", name: "Connaissance du site", axisNumber: 1, weight: 1, maxPoints: 10, orderIndex: 2, description: "Diagnostic écologique initial du site (faune, flore, habitats)" },
    { code: "E1.3", name: "Cahier des charges biodiversité", axisNumber: 1, weight: 1, maxPoints: 10, orderIndex: 3, description: "Intégration des enjeux biodiversité dans les cahiers des charges" },
    { code: "E1.4", name: "Diffusion des connaissances", axisNumber: 1, weight: 0.5, maxPoints: 10, orderIndex: 4, description: "Actions de sensibilisation et partage des connaissances" },
    { code: "M2.1", name: "Parti pris écologique", axisNumber: 2, weight: 1.5, maxPoints: 10, orderIndex: 1, description: "Choix d'aménagement favorables à la biodiversité" },
    { code: "M2.2", name: "Aménagements végétaux", axisNumber: 2, weight: 1, maxPoints: 10, orderIndex: 2, description: "Conception de strates végétales diversifiées et adaptées" },
    { code: "M2.3", name: "Gestion écologique", axisNumber: 2, weight: 1, maxPoints: 10, orderIndex: 3, description: "Plan de gestion écologique différencié" },
    { code: "M2.4", name: "Refuges et habitats", axisNumber: 2, weight: 1, maxPoints: 10, orderIndex: 4, description: "Installation de nichoirs, hôtels à insectes, mares" },
    { code: "B3.1", name: "Préservation des espèces", axisNumber: 3, weight: 1.5, maxPoints: 10, orderIndex: 1, description: "Mesures de préservation des espèces présentes sur le site" },
    { code: "B3.2", name: "Biotopes utiles", axisNumber: 3, weight: 1, maxPoints: 10, orderIndex: 2, description: "Création et maintien de biotopes fonctionnels" },
    { code: "B3.3", name: "Connectivité écologique", axisNumber: 3, weight: 1, maxPoints: 10, orderIndex: 3, description: "Contribution aux corridors écologiques et trame verte" },
    { code: "U4.1", name: "Services écosystémiques", axisNumber: 4, weight: 1, maxPoints: 10, orderIndex: 1, description: "Services rendus par la biodiversité aux usagers" },
    { code: "U4.2", name: "Mise en scène du vivant", axisNumber: 4, weight: 1, maxPoints: 10, orderIndex: 2, description: "Intégration esthétique et pédagogique de la nature" },
    { code: "U4.3", name: "Bien-être et biophilie", axisNumber: 4, weight: 1, maxPoints: 10, orderIndex: 3, description: "Contribution au bien-être des usagers par le contact avec la nature" },
  ];

  await db.insert(criteriaTable).values(
    criteriaData.map((c) => ({ ...c, referentialId: ref.id }))
  );

  const lifeCriteriaData = [
    { code: "E1.1", name: "Engagement en exploitation", axisNumber: 1, weight: 1.5, maxPoints: 10, orderIndex: 1, description: "Politique biodiversité du gestionnaire et suivi des engagements" },
    { code: "E1.2", name: "Suivi et observation", axisNumber: 1, weight: 1, maxPoints: 10, orderIndex: 2, description: "Inventaires réguliers et protocoles de suivi de la biodiversité" },
    { code: "E1.3", name: "Plan de gestion", axisNumber: 1, weight: 1, maxPoints: 10, orderIndex: 3, description: "Plan de gestion écologique formalisé et mis en œuvre" },
    { code: "E1.4", name: "Sensibilisation des occupants", axisNumber: 1, weight: 0.5, maxPoints: 10, orderIndex: 4, description: "Actions de sensibilisation des usagers à la biodiversité" },
    { code: "M2.1", name: "Gestion différenciée", axisNumber: 2, weight: 1.5, maxPoints: 10, orderIndex: 1, description: "Mise en place d'une gestion écologique différenciée des espaces" },
    { code: "M2.2", name: "Entretien des végétaux", axisNumber: 2, weight: 1, maxPoints: 10, orderIndex: 2, description: "Pratiques d'entretien favorables à la biodiversité" },
    { code: "M2.3", name: "Gestion de l'eau", axisNumber: 2, weight: 1, maxPoints: 10, orderIndex: 3, description: "Gestion écologique des eaux pluviales et d'arrosage" },
    { code: "M2.4", name: "Refuges et habitats", axisNumber: 2, weight: 1, maxPoints: 10, orderIndex: 4, description: "Maintien et amélioration des habitats pour la faune" },
    { code: "B3.1", name: "Richesse spécifique", axisNumber: 3, weight: 1.5, maxPoints: 10, orderIndex: 1, description: "Nombre et diversité des espèces observées sur le site" },
    { code: "B3.2", name: "Habitats fonctionnels", axisNumber: 3, weight: 1, maxPoints: 10, orderIndex: 2, description: "Qualité et fonctionnalité des habitats écologiques" },
    { code: "B3.3", name: "Connectivité du site", axisNumber: 3, weight: 1, maxPoints: 10, orderIndex: 3, description: "Intégration du site dans les corridors écologiques locaux" },
    { code: "U4.1", name: "Aménités pour les usagers", axisNumber: 4, weight: 1, maxPoints: 10, orderIndex: 1, description: "Bénéfices ressentis par les occupants (bien-être, qualité du cadre)" },
    { code: "U4.2", name: "Animation et pédagogie", axisNumber: 4, weight: 1, maxPoints: 10, orderIndex: 2, description: "Programmes d'animation et de découverte de la biodiversité" },
    { code: "U4.3", name: "Services écosystémiques", axisNumber: 4, weight: 1, maxPoints: 10, orderIndex: 3, description: "Services rendus par la biodiversité locale (régulation, alimentation)" },
  ];

  await db.insert(criteriaTable).values(
    lifeCriteriaData.map((c) => ({ ...c, referentialId: refLife.id }))
  );

  const [projBiotope] = await db.insert(projectsTable).values({
    name: "Biotope – Lille (59)",
    description: "Siège de la Métropole Européenne de Lille. Immeuble de bureaux de 30 000 m² sur sept étages avec toitures végétalisées, passerelles plantées et 3 000 m² d'espaces verts. Certifié BREEAM Excellent, label E+C- et WELL Gold. Réalisé par Linkcity Nord-Est avec les écologues d'Elan.",
    labelType: "construction",
    status: "certified",
    phase: "delivery",
    ownerId: owner1.id,
    evaluatorId: evaluator.id,
    verifierId: verifier.id,
    referentialId: ref.id,
    location: "Lille, Hauts-de-France",
    surface: 30000,
    submittedAt: new Date("2024-03-15"),
    certifiedAt: new Date("2024-11-20"),
  }).returning();

  const [projIssy] = await db.insert(projectsTable).values({
    name: "Issy Cœur de Ville – Issy-les-Moulineaux (92)",
    description: "Nouveau quartier conçu par Altarea avec l'architecte Denis Valode. 7 000 m² de forêt urbaine et 13 000 m² d'espaces verts. Incarne la ville du quart d'heure avec logements, commerces et espaces de biodiversité. Nichoirs et hôtels à insectes intégrés.",
    labelType: "construction",
    status: "certified",
    phase: "delivery",
    ownerId: owner2.id,
    evaluatorId: evaluator2.id,
    verifierId: verifier.id,
    referentialId: ref.id,
    location: "Issy-les-Moulineaux, Île-de-France",
    surface: 13000,
    submittedAt: new Date("2024-01-10"),
    certifiedAt: new Date("2024-09-05"),
  }).returning();

  const [projEvergreen] = await db.insert(projectsTable).values({
    name: "Campus Evergreen – Montrouge (92)",
    description: "Campus Crédit Agricole S.A. de 200 000 m² accueillant 8 000 collaborateurs. 8 hectares dont 4 hectares de jardins avec bassins. Plus grand espace vert de Montrouge (3% de la surface de la ville). Premier site labellisé BiodiverCity Life. Gestion différenciée, prairies fleuries, parcours pédagogique biodiversité.",
    labelType: "life",
    status: "certified",
    phase: "delivery",
    ownerId: owner3.id,
    evaluatorId: evaluator.id,
    verifierId: verifier.id,
    referentialId: refLife.id,
    location: "Montrouge, Île-de-France",
    surface: 200000,
    submittedAt: new Date("2023-09-01"),
    certifiedAt: new Date("2024-04-15"),
  }).returning();

  const [projCap3000] = await db.insert(projectsTable).values({
    name: "Cap 3000 – Saint-Laurent-du-Var (06)",
    description: "Centre commercial avec 17 760 m² de jardins créés, 4 282 m² désimperméabilisés, 4 450 m² de toitures végétalisées et 1 238 m² de jardins accessibles sur les toits. Programme ambitieux de reconquête écologique en zone littorale méditerranéenne.",
    labelType: "construction",
    status: "evaluating",
    phase: "conception",
    ownerId: owner2.id,
    amoId: amo1.id,
    evaluatorId: evaluator.id,
    referentialId: ref.id,
    location: "Saint-Laurent-du-Var, PACA",
    surface: 17760,
    contractStatus: "signed",
    paymentStatus: "paid",
    officialRegistrationAt: new Date("2025-01-15"),
    submittedAt: new Date("2025-01-20"),
  }).returning();

  const [projSeineMusicale] = await db.insert(projectsTable).values({
    name: "Seine Musicale – Boulogne-Billancourt (92)",
    description: "Équipement culturel de 2,35 hectares avec 6 755 m² de jardins sur le toit et 6 000 places de spectacle. La végétalisation intègre des habitats diversifiés en milieu insulaire, sur l'île Seguin. Un projet emblématique alliant culture et biodiversité.",
    labelType: "construction",
    status: "verification",
    ownerId: owner3.id,
    evaluatorId: evaluator2.id,
    verifierId: verifier.id,
    referentialId: ref.id,
    location: "Boulogne-Billancourt, Île-de-France",
    surface: 23500,
    submittedAt: new Date("2024-11-01"),
  }).returning();

  const [projChallenger] = await db.insert(projectsTable).values({
    name: "Challenger – Vélizy-Villacoublay (78)",
    description: "Campus Dassault Systèmes de 36 hectares dont 24 hectares de parc paysager. 139 espèces floristiques inventoriées et 50 espèces d'oiseaux observées. Un cas exemplaire de biodiversité en milieu tertiaire périurbain.",
    labelType: "life",
    status: "certified",
    phase: "delivery",
    ownerId: owner3.id,
    evaluatorId: evaluator2.id,
    verifierId: verifier.id,
    referentialId: refLife.id,
    location: "Vélizy-Villacoublay, Île-de-France",
    surface: 360000,
    submittedAt: new Date("2024-02-15"),
    certifiedAt: new Date("2024-10-01"),
  }).returning();

  const [projEikenott] = await db.insert(projectsTable).values({
    name: "Eikenøtt – Gland (Suisse)",
    description: "Écoquartier de 450 logements avec 2,1 hectares de prairies fleuries et 800 places vélos. Quartier sans voiture, modèle de mobilité douce et de biodiversité en milieu résidentiel suisse.",
    labelType: "construction",
    status: "certified",
    phase: "delivery",
    ownerId: owner1.id,
    evaluatorId: evaluator.id,
    verifierId: verifier.id,
    referentialId: ref.id,
    location: "Gland, Canton de Vaud, Suisse",
    surface: 21000,
    submittedAt: new Date("2023-06-01"),
    certifiedAt: new Date("2024-01-20"),
  }).returning();

  const [projNeoC] = await db.insert(projectsTable).values({
    name: "Neo-C – Nanterre (92)",
    description: "Programme résidentiel de 197 logements intégrant une démarche biodiversité dès la conception. Espaces verts partagés, corridors faunistiques et gestion écologique différenciée des espaces extérieurs.",
    labelType: "construction",
    status: "submitted",
    ownerId: owner2.id,
    amoId: amo1.id,
    evaluatorId: evaluator.id,
    referentialId: ref.id,
    location: "Nanterre, Île-de-France",
    surface: 12000,
    contractStatus: "sent",
    paymentStatus: "pending",
    officialRegistrationAt: new Date("2025-02-25"),
    submittedAt: new Date("2025-02-28"),
  }).returning();

  const [projOree] = await db.insert(projectsTable).values({
    name: "Orée du Lac – Bordeaux (33)",
    description: "Ensemble immobilier en bordure de lac avec préservation des zones humides existantes, création de corridors écologiques aquatiques et terrestres. Intégration paysagère exemplaire en milieu périurbain.",
    labelType: "construction",
    status: "draft",
    ownerId: owner3.id,
    referentialId: ref.id,
    location: "Bordeaux, Nouvelle-Aquitaine",
    surface: 18000,
  }).returning();

  const [projBollore] = await db.insert(projectsTable).values({
    name: "Hub Bolloré Logistics – Roissy CDG",
    description: "Plateforme logistique de 35 000 m² d'entrepôts et 7 500 m² de bureaux. Démarche biodiversité innovante en zone aéroportuaire avec reconquête écologique de friches industrielles et gestion différenciée.",
    labelType: "construction",
    status: "evaluating",
    phase: "conception",
    ownerId: owner1.id,
    amoId: amo2.id,
    evaluatorId: evaluator2.id,
    referentialId: ref.id,
    location: "Roissy-en-France, Île-de-France",
    surface: 42500,
    contractStatus: "signed",
    paymentStatus: "paid",
    officialRegistrationAt: new Date("2024-12-20"),
    submittedAt: new Date("2025-01-05"),
  }).returning();

  const proj1Criteria = await db.select().from(criteriaTable).where(eq(criteriaTable.referentialId, ref.id));

  for (const c of proj1Criteria) {
    const scores: Record<number, number[]> = {
      1: [9, 8, 8, 7],
      2: [9, 9, 8, 8],
      3: [8, 8, 7],
      4: [9, 8, 9],
    };
    const axisScores = scores[c.axisNumber] ?? [8];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 8;
    await db.insert(evaluationsTable).values({
      projectId: projBiotope.id,
      criterionId: c.id,
      score,
      justification: `Évaluation du critère ${c.code} pour Biotope Lille. ${c.name} : performance ${score >= 8 ? 'exemplaire' : 'satisfaisante'}. Score: ${score}/10`,
      evaluatorId: evaluator.id,
    });
  }

  for (const c of proj1Criteria) {
    const scores: Record<number, number[]> = {
      1: [10, 9, 9, 8],
      2: [9, 10, 8, 9],
      3: [9, 9, 8],
      4: [10, 9, 9],
    };
    const axisScores = scores[c.axisNumber] ?? [9];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 9;
    await db.insert(evaluationsTable).values({
      projectId: projIssy.id,
      criterionId: c.id,
      score,
      justification: `Évaluation du critère ${c.code} pour Issy Cœur de Ville. ${c.name} : la forêt urbaine de 7 000 m² démontre une ambition remarquable. Score: ${score}/10`,
      evaluatorId: evaluator2.id,
    });
  }

  for (const c of proj1Criteria) {
    const scores: Record<number, number[]> = {
      1: [8, 9, 7, 8],
      2: [8, 8, 9, 7],
      3: [7, 8, 7],
      4: [8, 7, 8],
    };
    const axisScores = scores[c.axisNumber] ?? [8];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 8;
    await db.insert(evaluationsTable).values({
      projectId: projEikenott.id,
      criterionId: c.id,
      score,
      justification: `Évaluation ${c.code} – Eikenøtt. Quartier sans voiture avec 2,1 ha de prairies fleuries. ${c.name} : score ${score}/10`,
      evaluatorId: evaluator.id,
    });
  }

  for (const c of proj1Criteria) {
    const scores: Record<number, number[]> = {
      1: [7, 6, 7, 5],
      2: [8, 7, 6, 7],
      3: [7, 6, 6],
      4: [7, 8, 7],
    };
    const axisScores = scores[c.axisNumber] ?? [7];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 7;
    await db.insert(evaluationsTable).values({
      projectId: projCap3000.id,
      criterionId: c.id,
      score,
      justification: `Évaluation en cours – ${c.code} – Cap 3000. 17 760 m² de jardins créés en zone littorale. Score provisoire: ${score}/10`,
      evaluatorId: evaluator.id,
    });
  }

  for (const c of proj1Criteria) {
    const scores: Record<number, number[]> = {
      1: [9, 8, 8, 7],
      2: [8, 9, 8, 9],
      3: [9, 8, 8],
      4: [10, 9, 9],
    };
    const axisScores = scores[c.axisNumber] ?? [8];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 8;
    await db.insert(evaluationsTable).values({
      projectId: projSeineMusicale.id,
      criterionId: c.id,
      score,
      justification: `Évaluation ${c.code} – Seine Musicale. 6 755 m² de jardins sur le toit de l'île Seguin. ${c.name} : ${score}/10`,
      evaluatorId: evaluator2.id,
    });
  }

  for (const c of proj1Criteria) {
    const scores: Record<number, number[]> = {
      1: [6, 5, 5, 4],
      2: [6, 5, 4, 5],
      3: [5, 5, 4],
      4: [6, 5, 5],
    };
    const axisScores = scores[c.axisNumber] ?? [5];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 5;
    await db.insert(evaluationsTable).values({
      projectId: projBollore.id,
      criterionId: c.id,
      score,
      justification: `Évaluation préliminaire ${c.code} – Hub Bolloré Logistics. Contexte aéroportuaire contraignant. Score initial: ${score}/10`,
      evaluatorId: evaluator2.id,
    });
  }

  const lifeCriteria = await db.select().from(criteriaTable).where(eq(criteriaTable.referentialId, refLife.id));

  for (const c of lifeCriteria) {
    const scores: Record<number, number[]> = {
      1: [10, 9, 9, 8],
      2: [9, 9, 8, 9],
      3: [8, 9, 8],
      4: [9, 9, 8],
    };
    const axisScores = scores[c.axisNumber] ?? [9];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 9;
    await db.insert(evaluationsTable).values({
      projectId: projEvergreen.id,
      criterionId: c.id,
      score,
      justification: `Évaluation Life ${c.code} – Campus Evergreen. 4 ha de jardins, gestion différenciée exemplaire, parcours pédagogique. ${c.name} : ${score}/10`,
      evaluatorId: evaluator.id,
    });
  }

  for (const c of lifeCriteria) {
    const scores: Record<number, number[]> = {
      1: [9, 10, 8, 8],
      2: [10, 9, 9, 8],
      3: [10, 9, 9],
      4: [9, 10, 9],
    };
    const axisScores = scores[c.axisNumber] ?? [9];
    const scoreIndex = c.orderIndex - 1;
    const score = axisScores[scoreIndex] ?? 9;
    await db.insert(evaluationsTable).values({
      projectId: projChallenger.id,
      criterionId: c.id,
      score,
      justification: `Évaluation Life ${c.code} – Challenger. 139 espèces floristiques, 50 espèces d'oiseaux sur 36 ha. ${c.name} : ${score}/10`,
      evaluatorId: evaluator2.id,
    });
  }

  await db.insert(commentsTable).values([
    { projectId: projBiotope.id, authorId: evaluator.id, content: "Dossier exemplaire. La collaboration pluridisciplinaire (paysagère, écologique, architecturale) a permis d'aboutir à des espaces verts qualitatifs et durables sur les 7 toitures-terrasses.", commentType: "comment" },
    { projectId: projBiotope.id, authorId: owner1.id, content: "Le plan de gestion écologique est désormais en place et fait l'objet d'un suivi strict. Les 2 passerelles végétalisées sont opérationnelles.", commentType: "comment" },
    { projectId: projBiotope.id, authorId: verifier.id, content: "Audit de conformité réalisé sur site. Toutes les dispositions annoncées sont conformes. Label recommandé.", commentType: "audit_note" },
    { projectId: projBiotope.id, authorId: admin.id, content: "Label BiodiverCity Construction délivré – Félicitations à Linkcity Nord-Est et à l'équipe du Biotope !", commentType: "status_change" },
    { projectId: projIssy.id, authorId: evaluator2.id, content: "La forêt urbaine de 7 000 m² est un atout majeur du projet. Les 13 000 m² d'espaces verts créent un véritable poumon vert en centre-ville.", commentType: "comment" },
    { projectId: projIssy.id, authorId: owner2.id, content: "Les nichoirs et hôtels à insectes sont installés conformément au plan de gestion. Les premières espèces d'oiseaux ont déjà été observées.", commentType: "comment" },
    { projectId: projIssy.id, authorId: verifier.id, content: "Audit final validé. Le concept de ville du quart d'heure est parfaitement intégré avec les dimensions biodiversité.", commentType: "audit_note" },
    { projectId: projCap3000.id, authorId: evaluator.id, content: "Dossier reçu. L'ambition de 17 760 m² de jardins en zone littorale est notable. Évaluation en cours, précisions attendues sur la gestion des toitures végétalisées.", commentType: "comment" },
    { projectId: projSeineMusicale.id, authorId: evaluator2.id, content: "Évaluation complète. Les jardins sur toiture de l'île Seguin représentent un cas unique d'intégration biodiversité sur un équipement culturel.", commentType: "comment" },
    { projectId: projNeoC.id, authorId: evaluator.id, content: "Dossier reçu pour les 197 logements. Planification de l'évaluation en cours.", commentType: "comment" },
  ]);

  await db.insert(notificationsTable).values([
    { userId: evaluator.id, title: "Nouveau dossier assigné", message: "Le projet 'Neo-C – Nanterre' vous a été assigné pour évaluation.", type: "assignment", projectId: projNeoC.id, projectName: projNeoC.name },
    { userId: evaluator.id, title: "Évaluation en cours", message: "L'évaluation du projet 'Cap 3000' est en cours. Merci de finaliser les critères de l'axe 2.", type: "status_change", projectId: projCap3000.id, projectName: projCap3000.name },
    { userId: owner1.id, title: "Label obtenu", message: "Félicitations ! Votre projet 'Biotope – Lille' a obtenu le label BiodiverCity Construction.", type: "status_change", projectId: projBiotope.id, projectName: projBiotope.name },
    { userId: owner2.id, title: "Label obtenu", message: "Félicitations ! Votre projet 'Issy Cœur de Ville' a obtenu le label BiodiverCity Construction.", type: "status_change", projectId: projIssy.id, projectName: projIssy.name },
    { userId: owner3.id, title: "Vérification en cours", message: "Le projet 'Seine Musicale' est en phase de vérification par l'auditeur.", type: "status_change", projectId: projSeineMusicale.id, projectName: projSeineMusicale.name },
    { userId: admin.id, title: "Nouveau dossier soumis", message: "Le projet 'Orée du Lac – Bordeaux' a été créé en mode brouillon.", type: "status_change", projectId: projOree.id, projectName: projOree.name },
    { userId: verifier.id, title: "Audit requis", message: "Le projet 'Seine Musicale – Boulogne-Billancourt' nécessite un audit de conformité.", type: "assignment", projectId: projSeineMusicale.id, projectName: projSeineMusicale.name },
    { userId: owner3.id, title: "Label Life obtenu", message: "Le campus Challenger a obtenu le label BiodiverCity Life avec 139 espèces floristiques et 50 espèces d'oiseaux.", type: "status_change", projectId: projChallenger.id, projectName: projChallenger.name },
  ]);

  await db.insert(emailTemplatesTable).values([
    {
      code: "official_registration",
      name: "Enregistrement officiel — contrat & facture",
      subject: "Contrat de labellisation BiodiverCity — {{projectName}}",
      body: `Bonjour {{ownerName}},

Nous vous remercions pour votre demande de labellisation BiodiverCity du projet "{{projectName}}".

Vous trouverez dans votre espace projet :
• le contrat de labellisation (référence {{contractRef}})
• la facture correspondante (référence {{invoiceRef}}, {{amountTtc}} TTC)
• les conditions générales d'utilisation du Label

Merci de procéder au règlement sous 30 jours afin que nous puissions démarrer la phase d'évaluation.

L'équipe CIBI`,
      description: "Envoyé au MOA lors de l'enregistrement officiel du projet.",
    },
    {
      code: "payment_received",
      name: "Paiement encaissé",
      subject: "Paiement reçu — {{projectName}}",
      body: `Bonjour {{ownerName}},

Nous vous confirmons la bonne réception du paiement pour le projet "{{projectName}}".

L'évaluation de votre dossier va maintenant pouvoir démarrer. Vous serez notifié à chaque étape clé du processus.

L'équipe CIBI`,
      description: "Envoyé au MOA dès qu'un paiement est marqué comme encaissé.",
    },
    {
      code: "certificate_issued",
      name: "Certificat délivré",
      subject: "Certificat BiodiverCity délivré — {{projectName}}",
      body: `Félicitations {{ownerName}} !

Le projet "{{projectName}}" a obtenu le label {{labelType}}.

Votre certificat (code unique : {{certificateCode}}) est disponible en téléchargement depuis votre espace projet. Il est également vérifiable publiquement à l'adresse suivante : {{verifyUrl}}

L'équipe CIBI`,
      description: "Envoyé au MOA à l'émission du certificat de labellisation.",
    },
    {
      code: "status_changed",
      name: "Changement de statut du dossier",
      subject: "Mise à jour du dossier — {{projectName}}",
      body: `Bonjour {{recipientName}},

Le statut du projet "{{projectName}}" est passé à : {{newStatus}}.

Connectez-vous à votre espace projet pour consulter les détails.

L'équipe CIBI`,
      description: "Notification générique de changement de statut.",
    },
  ]);

  await db.insert(chatMessagesTable).values([
    { projectId: projBiotope.id, authorId: owner1.id, content: "Bonjour à toute l'équipe, je viens d'ouvrir le dossier sur la plateforme. N'hésitez pas si vous avez besoin de précisions." },
    { projectId: projBiotope.id, authorId: evaluator.id, content: "Bonjour, dossier bien reçu. Je commence l'analyse des 7 toitures-terrasses cette semaine." },
    { projectId: projCap3000.id, authorId: amo1.id, content: "Bonjour, en tant qu'AMO je transmets les pièces complémentaires sur les toitures végétalisées d'ici vendredi." },
    { projectId: projCap3000.id, authorId: evaluator.id, content: "Parfait, merci. J'attends ces éléments pour finaliser l'évaluation de l'axe 2." },
    { projectId: projNeoC.id, authorId: amo1.id, content: "Bonjour, l'enregistrement officiel de Neo-C est en place. Le contrat a été envoyé." },
    { projectId: projNeoC.id, authorId: owner1.id, content: "Bien reçu, le règlement sera émis sous 30 jours." },
    { projectId: projNeoC.id, authorId: evaluator.id, content: "Je démarre l'instruction technique dès réception du paiement." },
  ]);

  console.log("Database seeded with real BiodiverCity labeled projects");
}
