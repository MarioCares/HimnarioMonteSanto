import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "../api/current-user.api";

export function useCurrentUser(userId: string) {
	return useQuery({
		queryKey: ["identity", "me", userId],
		queryFn: getCurrentUser,
	});
}
