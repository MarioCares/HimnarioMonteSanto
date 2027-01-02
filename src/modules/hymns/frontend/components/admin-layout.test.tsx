// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "@/modules/identity/frontend/api/current-user.api";
import { authClient } from "@/modules/identity/frontend/auth-client";
import { AdminLayout } from "./admin-layout";

vi.mock("@/modules/identity/frontend/api/current-user.api", () => ({
	getCurrentUser: vi.fn(),
}));
vi.mock("@/modules/identity/frontend/auth-client", () => ({
	authClient: { useSession: vi.fn() },
}));
vi.mock("@tanstack/react-router", () => ({
	Outlet: () => <p>Contenido administrativo</p>,
	Link: ({ children }: { children: React.ReactNode }) => (
		<span>{children}</span>
	),
}));
afterEach(cleanup);
describe("admin layout access boundary", () => {
	it.each(["member", "admin"] as const)(
		"renders content only for an admin (%s)",
		async (role) => {
			vi.mocked(authClient.useSession).mockReturnValue({
				data: { user: { id: "user" } },
				isPending: false,
			} as ReturnType<typeof authClient.useSession>);
			vi.mocked(getCurrentUser).mockResolvedValue({
				id: "user",
				name: "Usuario",
				email: "user@example.com",
				role,
			});
			const client = new QueryClient({
				defaultOptions: { queries: { retry: false } },
			});
			render(
				<QueryClientProvider client={client}>
					<AdminLayout userId="user" />
				</QueryClientProvider>,
			);
			if (role === "admin")
				expect(
					await screen.findByText("Contenido administrativo"),
				).toBeInTheDocument();
			else {
				expect(
					await screen.findByText("Solo para administradores."),
				).toBeInTheDocument();
				expect(
					screen.queryByText("Contenido administrativo"),
				).not.toBeInTheDocument();
			}
			client.clear();
		},
	);
	it("does not expose the previous user's content when sessions change", async () => {
		vi.mocked(authClient.useSession).mockReturnValue({
			data: { user: { id: "other" } },
			isPending: false,
		} as ReturnType<typeof authClient.useSession>);
		vi.mocked(getCurrentUser).mockResolvedValue({
			id: "old",
			name: "Anterior",
			email: "old@example.com",
			role: "admin",
		});
		const client = new QueryClient();
		render(
			<QueryClientProvider client={client}>
				<AdminLayout userId="old" />
			</QueryClientProvider>,
		);
		expect(
			await screen.findByText("Solo para administradores."),
		).toBeInTheDocument();
		expect(
			screen.queryByText("Contenido administrativo"),
		).not.toBeInTheDocument();
		client.clear();
	});
});
