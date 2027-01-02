import { isRedirect } from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/frontend/http/api-error";
import { getCurrentUser } from "../api/current-user.api";
import { requireAdmin } from "./require-admin";

vi.mock("../api/current-user.api", () => ({ getCurrentUser: vi.fn() }));
const user = {
	id: "admin",
	name: "Admin",
	email: "admin@example.com",
	role: "admin" as const,
};
beforeEach(() => vi.resetAllMocks());
describe("admin route guard", () => {
	it("obtains the authoritative role before allowing access", async () => {
		vi.mocked(getCurrentUser).mockResolvedValue(user);
		expect(await requireAdmin({ location: { href: "/admin/himnos" } })).toEqual(
			{ adminUser: user },
		);
	});
	it("rejects a member even with a valid session", async () => {
		vi.mocked(getCurrentUser).mockResolvedValue({ ...user, role: "member" });
		await expect(
			requireAdmin({ location: { href: "/admin/himnos" } }),
		).rejects.toThrow("solo para administradores");
	});
	it("redirects expired sessions to login preserving the internal destination", async () => {
		vi.mocked(getCurrentUser).mockRejectedValue(
			new ApiError("UNAUTHENTICATED", "Sin sesión", 401),
		);
		try {
			await requireAdmin({ location: { href: "/admin/categorias" } });
			throw new Error("Expected redirect");
		} catch (error) {
			expect(isRedirect(error)).toBe(true);
			expect(error).toMatchObject({
				options: { to: "/login", search: { redirect: "/admin/categorias" } },
			});
		}
	});
	it("does not treat a network error as permission to enter", async () => {
		vi.mocked(getCurrentUser).mockRejectedValue(new Error("Sin conexión"));
		await expect(
			requireAdmin({ location: { href: "/admin/himnos" } }),
		).rejects.toThrow("Sin conexión");
	});
});
