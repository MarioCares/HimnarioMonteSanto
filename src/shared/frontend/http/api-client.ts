import axios from "axios";
import { apiErrorSchema } from "@/shared/contracts/api-response";
import { ApiError } from "./api-error";

export function normalizeApiError(error: unknown): unknown {
	if (!axios.isAxiosError(error)) return error;
	const parsed = apiErrorSchema.safeParse(error.response?.data);
	if (parsed.success) {
		const { code, message, details } = parsed.data.error;
		return new ApiError(code, message, error.response?.status ?? 500, details);
	}
	if (!error.response)
		return new ApiError(
			"NETWORK_ERROR",
			"No fue posible conectar con el servidor.",
			0,
		);
	return new ApiError(
		"HTTP_ERROR",
		"No fue posible completar la solicitud.",
		error.response.status,
	);
}

export const api = axios.create({
	baseURL: "/api/v1",
	withCredentials: true,
	timeout: 15_000,
});
api.interceptors.response.use(
	(response) => response,
	(error: unknown) => Promise.reject(normalizeApiError(error)),
);
