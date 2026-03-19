import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const referentialsTable = pgTable("referentials", {
  id: serial("id").primaryKey(),
  version: text("version").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  labelType: text("label_type").notNull().default("construction"),
  active: boolean("active").notNull().default(true),
  eligibilityRules: text("eligibility_rules"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertReferentialSchema = createInsertSchema(referentialsTable).omit({ id: true, createdAt: true });
export type InsertReferential = z.infer<typeof insertReferentialSchema>;
export type Referential = typeof referentialsTable.$inferSelect;
