import { pgTable, text, serial, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { referentialsTable } from "./referentials";

export const criteriaTable = pgTable("criteria", {
  id: serial("id").primaryKey(),
  referentialId: integer("referential_id").notNull().references(() => referentialsTable.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  axisNumber: integer("axis_number").notNull(),
  weight: real("weight").notNull().default(1),
  maxPoints: real("max_points").notNull().default(10),
  requiredProofs: text("required_proofs"),
  orderIndex: integer("order_index").notNull().default(0),
});

export const insertCriterionSchema = createInsertSchema(criteriaTable).omit({ id: true });
export type InsertCriterion = z.infer<typeof insertCriterionSchema>;
export type Criterion = typeof criteriaTable.$inferSelect;
