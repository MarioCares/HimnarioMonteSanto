import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { PublicHymnalPage } from "@/modules/hymns/frontend/pages/public-hymnal-page";
import {
	type PublicSearch,
	publicSearchSchema,
} from "@/modules/hymns/frontend/public/public-search";
export const Route = createFileRoute("/himnario/")({
	validateSearch: publicSearchSchema,
	component: HymnalRoute,
});
function HymnalRoute() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const change = useCallback(
		(patch: Partial<PublicSearch>) => {
			void navigate({ search: (previous) => ({ ...previous, ...patch }) });
		},
		[navigate],
	);
	return <PublicHymnalPage search={search} onChange={change} />;
}
