import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/shared/frontend/http/api-client";
import { publicHymnalApi } from "./public-hymnal.api";

afterEach(() => vi.restoreAllMocks());
describe("public GET adapter", () => {
	it("uses the public cache policy and repeated tag serialization", async () => {
		const get = vi.spyOn(api, "get").mockResolvedValue({
			data: {
				success: true,
				data: { items: [], total: 0, page: 1, pageSize: 20 },
			},
		});
		const signal = new AbortController().signal;
		await publicHymnalApi.list(
			{ q: "7", page: 1, tags: ["todas", "prueba"] },
			signal,
		);
		expect(get).toHaveBeenCalledWith("/hymns", {
			signal,
			params: {
				page: 1,
				pageSize: 20,
				originalNumber: 7,
				categoryId: undefined,
				tags: ["todas", "prueba"],
			},
			paramsSerializer: { indexes: null },
		});
		expect(get.mock.calls[0]?.[1]?.headers).toBeUndefined();
	});
	it("fetches labels from the paginated tag endpoint", async () => {
		const get = vi.spyOn(api, "get").mockResolvedValue({
			data: {
				success: true,
				data: { items: ["todas"], total: 1, page: 1, pageSize: 10 },
			},
		});
		expect(
			await publicHymnalApi.tags({ page: 1, pageSize: 10, search: "" }),
		).toMatchObject({ items: ["todas"] });
		expect(get).toHaveBeenCalledWith(
			"/hymns/tags",
			expect.objectContaining({
				params: { page: 1, pageSize: 10, search: "" },
			}),
		);
	});
});
