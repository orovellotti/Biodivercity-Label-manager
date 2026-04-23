import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const projectsTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  labelType: text("label_type").notNull().default("construction"),
  status: text("status").notNull().default("draft"),
  phase: text("phase"),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  amoId: integer("amo_id").references(() => usersTable.id),
  evaluatorId: integer("evaluator_id").references(() => usersTable.id),
  verifierId: integer("verifier_id").references(() => usersTable.id),
  referentialId: integer("referential_id"),
  location: text("location"),
  surface: real("surface"),
  projectTypology: text("project_typology"),
  contractStatus: text("contract_status").notNull().default("not_issued"),
  paymentStatus: text("payment_status").notNull().default("not_due"),
  certificateCode: text("certificate_code"),
  officialRegistrationAt: timestamp("official_registration_at", { withTimezone: true }),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  certifiedAt: timestamp("certified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertProjectSchema = createInsertSchema(projectsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projectsTable.$inferSelect;
