import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const generatedDocumentsTable = pgTable("generated_documents", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  reference: text("reference").notNull(),
  amountHt: integer("amount_ht"),
  vatRate: integer("vat_rate"),
  status: text("status").notNull().default("issued"),
  storagePath: text("storage_path"),
  metadata: text("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertGeneratedDocumentSchema = createInsertSchema(generatedDocumentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertGeneratedDocument = z.infer<typeof insertGeneratedDocumentSchema>;
export type GeneratedDocument = typeof generatedDocumentsTable.$inferSelect;
