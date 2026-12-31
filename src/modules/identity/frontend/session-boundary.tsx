import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { authClient } from "./auth-client";
import { clearCacheOnSessionChange } from "./session-cache";

export function SessionBoundary() {
	const { data: session, isPending } = authClient.useSession();
	const queryClient = useQueryClient();
	const router = useRouter();
	const previousUserId = useRef<string | null | undefined>(undefined);

	useEffect(() => {
		if (isPending) return;
		const nextUserId = session?.user.id ?? null;
		const previous = previousUserId.current;
		previousUserId.current = nextUserId;
		clearCacheOnSessionChange(queryClient, previous, nextUserId);
		if (previous !== undefined && previous !== nextUserId)
			void router.invalidate();
	}, [session?.user.id, isPending, queryClient, router]);
	return null;
}
