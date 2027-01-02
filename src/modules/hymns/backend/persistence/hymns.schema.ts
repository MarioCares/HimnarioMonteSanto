import { relations, sql } from "drizzle-orm";
import {
	check,
	index,
	integer,
	pgTable,
	text,
	uuid,
} from "drizzle-orm/pg-core";
import { categories } from "./categories.schema";

export const hymns = pgTable(
	"hymns",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		originalNumber: integer("original_number"),
		title: text("title").notNull(),
		lyrics: text("lyrics").notNull(),
		page: integer("page").notNull(),
		categoryId: uuid("category_id")
			.notNull()
			.references(() => categories.id, { onDelete: "restrict" }),
		tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
	},
	(table) => [
		check("hymns_original_number_positive", sql`${table.originalNumber} > 0`),
		check("hymns_title_not_blank", sql`length(btrim(${table.title})) > 0`),
		check("hymns_lyrics_not_blank", sql`length(btrim(${table.lyrics})) > 0`),
		check("hymns_page_positive", sql`${table.page} > 0`),
		index("hymns_category_id_idx").on(table.categoryId),
		index("hymns_tags_idx").using("gin", table.tags),
	],
);

export const hymnsRelations = relations(hymns, ({ one }) => ({
	category: one(categories, {
		fields: [hymns.categoryId],
		references: [categories.id],
	}),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
	hymns: many(hymns),
}));
