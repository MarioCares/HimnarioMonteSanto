import { sql } from "drizzle-orm";
import { check, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const categories = pgTable(
	"categories",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		name: text("name").notNull(),
	},
	(table) => [
		check("categories_name_not_blank", sql`length(btrim(${table.name})) > 0`),
		uniqueIndex("categories_name_unique").on(sql`lower(btrim(${table.name}))`),
	],
);
