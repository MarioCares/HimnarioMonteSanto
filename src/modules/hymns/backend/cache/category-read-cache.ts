import {
	createPublicReadCache,
	type OpenPublicReadCache,
	PUBLIC_READ_CACHE_CONTROL,
	PUBLIC_READ_CACHE_TTL_SECONDS,
	type PublicReadCacheStore,
} from "@/shared/backend/http/public-read-cache";
export const CATEGORY_CACHE_TTL_SECONDS = PUBLIC_READ_CACHE_TTL_SECONDS;
export const CATEGORY_PUBLIC_CACHE_CONTROL = PUBLIC_READ_CACHE_CONTROL;
export type CategoryCacheStore = PublicReadCacheStore;
export type OpenCategoryCache = OpenPublicReadCache;
export function createCategoryReadCache(
	options: { openCache?: OpenCategoryCache } = {},
) {
	return createPublicReadCache({
		...options,
		cacheName: "category-reads-v1",
		namespace: "category-cache",
		header: "X-Category-Cache",
	});
}
export type CategoryReadCache = ReturnType<typeof createCategoryReadCache>;
