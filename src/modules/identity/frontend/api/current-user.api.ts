import { api } from "@/shared/frontend/http/api-client";
import { currentUserResponseSchema } from "../../contracts/current-user";

export async function getCurrentUser() {
	const response = await api.get<unknown>("/identity/me");
	return currentUserResponseSchema.parse(response.data).data;
}
