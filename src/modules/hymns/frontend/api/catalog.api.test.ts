import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/shared/frontend/http/api-client";
import { categoriesApi, hymnsApi } from "./catalog.api";

afterEach(() => vi.restoreAllMocks());
describe("administration HTTP adapter", () => {
	it("requests fresh administrative lists with an abort signal", async () => {
		const get = vi.spyOn(api, "get").mockResolvedValue({
			data: {
				success: true,
				data: { items: [], total: 0, page: 1, pageSize: 20 },
			},
		});
		const controller = new AbortController();
		await categoriesApi.list({ page: 1, pageSize: 20 }, controller.signal);
		await hymnsApi.list(
			{ page: 1, pageSize: 20, tags: ["uno", "dos"] },
			controller.signal,
		);
		for (const [, config] of get.mock.calls)
			expect(config).toMatchObject({
				signal: controller.signal,
				headers: { "Cache-Control": "no-store" },
			});
		expect(get).toHaveBeenLastCalledWith(
			"/hymns",
			expect.objectContaining({ paramsSerializer: { indexes: null } }),
		);
	});
	it("rejects an invalid server response instead of rendering unsafe assumptions", async () => {
		vi.spyOn(api, "get").mockResolvedValue({
			data: { success: true, data: { id: 12, name: null } },
		});
		await expect(categoriesApi.get("id")).rejects.toThrow();
	});
	it("accepts DELETE 204 without parsing an empty JSON body", async () => {
		const remove = vi.spyOn(api, "delete").mockResolvedValue({ status: 204 });
		await expect(categoriesApi.delete("id")).resolves.toBeUndefined();
		await expect(hymnsApi.delete("id")).resolves.toBeUndefined();
		expect(remove).toHaveBeenCalledTimes(2);
	});
});
