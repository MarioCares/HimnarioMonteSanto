import * as categoriesSchema from "@/modules/hymns/backend/persistence/categories.schema";
import * as hymnsSchema from "@/modules/hymns/backend/persistence/hymns.schema";
import * as identitySchema from "@/modules/identity/backend/persistence/auth.schema";

export const schema = {
	...identitySchema,
	...categoriesSchema,
	...hymnsSchema,
};
