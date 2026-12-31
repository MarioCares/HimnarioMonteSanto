import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApplicationError } from "@/shared/application/application-error";
import { DomainError } from "@/shared/domain/domain-error";
import { handleHttpError } from "./error-handler";

describe("HTTP error boundary", () => {
	it.each([
		[
			new ApplicationError("not_found", "HYMN_NOT_FOUND", "No existe."),
			404,
			"HYMN_NOT_FOUND",
		],
		[
			new ApplicationError("conflict", "NAME_CONFLICT", "Ya existe."),
			409,
			"NAME_CONFLICT",
		],
		[new DomainError("INVALID_NAME", "Nombre inválido."), 400, "INVALID_NAME"],
	] as const)(
		"maps application and domain errors to HTTP",
		async (error, status, code) => {
			const app = new Hono().onError(handleHttpError).get("/", () => {
				throw error;
			});
			const response = await app.request("/");
			expect(response.status).toBe(status);
			expect(await response.json()).toMatchObject({
				success: false,
				error: { code, message: error.message },
			});
		},
	);
	it("serializes field validation details", async () => {
		const app = new Hono().onError(handleHttpError).get("/", () => {
			z.object({ email: z.email() }).parse({ email: "invalid" });
			return new Response();
		});
		const response = await app.request("/");
		expect(response.status).toBe(400);
		expect(await response.json()).toMatchObject({
			error: {
				code: "VALIDATION_ERROR",
				details: { fieldErrors: { email: expect.any(Array) } },
			},
		});
	});
	it("hides infrastructure errors in both response and logs", async () => {
		const logger = vi.spyOn(console, "error").mockImplementation(() => {});
		try {
			const app = new Hono().onError(handleHttpError).get("/", () => {
				throw new Error("postgresql://private:password@database");
			});
			const response = await app.request("/");
			expect(response.status).toBe(500);
			expect(await response.text()).not.toContain("password");
			expect(JSON.stringify(logger.mock.calls)).not.toContain("password");
		} finally {
			logger.mockRestore();
		}
	});
});
