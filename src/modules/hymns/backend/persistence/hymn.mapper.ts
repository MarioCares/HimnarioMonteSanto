import { Hymn } from "../../domain/entities/hymn.entity";
import type { hymns } from "./hymns.schema";

export function toDomainHymn(row: typeof hymns.$inferSelect): Hymn {
	return Hymn.create(row);
}
export function toPersistenceHymn(hymn: Hymn): typeof hymns.$inferInsert {
	return hymn.toPrimitives();
}
