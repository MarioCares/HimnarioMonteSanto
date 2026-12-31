import type { SessionReader } from "../../application/ports/session-reader";
import type { AuthenticatedUser } from "../../domain/models/authenticated-user";
import type { Auth } from "../auth/auth";

export class BetterAuthProvider implements SessionReader {
	constructor(private readonly auth: Auth) {}

	async getCurrentUser(
		headers: Readonly<Record<string, string>>,
	): Promise<AuthenticatedUser | null> {
		const session = await this.auth.api.getSession({
			headers: new Headers(headers),
		});
		if (!session) return null;
		const user = session.user;
		return {
			id: user.id,
			name: user.name,
			email: user.email,
			role: user.role === "admin" ? "admin" : "member",
		};
	}
}
