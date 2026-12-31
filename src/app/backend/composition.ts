import type { SessionReader } from "@/modules/identity/application/ports/session-reader";
import { createAuth } from "@/modules/identity/backend/auth/auth";
import { BetterAuthProvider } from "@/modules/identity/backend/providers/better-auth.provider";
import { createDb } from "@/shared/backend/database/db";
import type { RuntimeBindings } from "./env";

export type AppServices = {
	sessions: SessionReader;
	handleAuth(request: Request): Promise<Response> | Response;
};
export function composeServices(env: RuntimeBindings): AppServices {
	const db = createDb(env.DATABASE_URL);
	const auth = createAuth(db, env);
	return {
		sessions: new BetterAuthProvider(auth),
		handleAuth: (request) => auth.handler(request),
	};
}
