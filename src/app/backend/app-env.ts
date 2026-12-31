import type { AuthenticatedUser } from "@/modules/identity/domain/models/authenticated-user";
import type { AppServices } from "./composition";
import type { RuntimeBindings } from "./env";

export type AppEnv = {
	Bindings: RuntimeBindings;
	Variables: { services: AppServices; user: AuthenticatedUser };
};
