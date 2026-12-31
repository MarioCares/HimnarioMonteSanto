import type { AuthenticatedUser } from "../../domain/models/authenticated-user";

export interface SessionReader {
	getCurrentUser(
		headers: Readonly<Record<string, string>>,
	): Promise<AuthenticatedUser | null>;
}
