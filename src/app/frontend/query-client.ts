import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/frontend/http/api-error";

export function createQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: 5 * 60_000,
				refetchOnWindowFocus: false,
				retry: (count, error) =>
					!(
						error instanceof ApiError &&
						error.status >= 400 &&
						error.status < 500
					) && count < 1,
			},
			mutations: { retry: 0 },
		},
	});
}
