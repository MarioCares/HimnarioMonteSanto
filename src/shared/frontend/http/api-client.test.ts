import { AxiosError, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";
import { normalizeApiError } from "./api-client";

describe("API error normalization", () => {
	it("preserves nested backend code, message and validation details", () => {
		const response = {
			status: 409,
			data: {
				success: false,
				error: {
					code: "CONFLICT",
					message: "El nombre ya existe.",
					details: { field: "name" },
				},
			},
		} as AxiosResponse;
		const error = normalizeApiError(
			new AxiosError(
				"Request failed",
				undefined,
				undefined,
				undefined,
				response,
			),
		);
		expect(error).toMatchObject({
			name: "ApiError",
			status: 409,
			code: "CONFLICT",
			message: "El nombre ya existe.",
			details: { field: "name" },
		});
	});
	it("distinguishes connection errors", () => {
		expect(normalizeApiError(new AxiosError("offline"))).toMatchObject({
			code: "NETWORK_ERROR",
			status: 0,
		});
	});
	it("does not expose HTML error responses", () => {
		const response = {
			status: 502,
			data: "<html>upstream detail</html>",
		} as AxiosResponse;
		expect(
			normalizeApiError(
				new AxiosError("failed", undefined, undefined, undefined, response),
			),
		).toMatchObject({
			code: "HTTP_ERROR",
			status: 502,
			message: "No fue posible completar la solicitud.",
		});
	});
});
