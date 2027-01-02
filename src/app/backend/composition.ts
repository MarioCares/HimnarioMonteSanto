import {
	type CategoryUseCases,
	createCategoryUseCases,
} from "@/modules/hymns/backend/composition/categories.composition";
import {
	createHymnUseCases,
	type HymnUseCases,
} from "@/modules/hymns/backend/composition/hymns.composition";
import type { SessionReader } from "@/modules/identity/application/ports/session-reader";
import { createAuth } from "@/modules/identity/backend/auth/auth";
import { BetterAuthProvider } from "@/modules/identity/backend/providers/better-auth.provider";
import { createDb } from "@/shared/backend/database/db";
import type { RuntimeBindings } from "./env";

export type AppServices = {
	categories: {
		[Key in keyof CategoryUseCases]: Pick<CategoryUseCases[Key], "execute">;
	};
	hymns: { [Key in keyof HymnUseCases]: Pick<HymnUseCases[Key], "execute"> };
	sessions: SessionReader;
	handleAuth(request: Request): Promise<Response> | Response;
};
export function composeServices(env: RuntimeBindings): AppServices {
	const db = createDb(env.DATABASE_URL);
	const auth = createAuth(db, env);
	return {
		hymns: createHymnUseCases(db),
		categories: createCategoryUseCases(db),
		sessions: new BetterAuthProvider(auth),
		handleAuth: (request) => auth.handler(request),
	};
}
