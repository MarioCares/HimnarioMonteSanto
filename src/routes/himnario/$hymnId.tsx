import { createFileRoute } from "@tanstack/react-router";
import { PublicHymnPage } from "@/modules/hymns/frontend/pages/public-hymn-page";
import { publicSearchSchema } from "@/modules/hymns/frontend/public/public-search";
export const Route = createFileRoute("/himnario/$hymnId")({
	validateSearch: publicSearchSchema,
	component: () => (
		<PublicHymnPage id={Route.useParams().hymnId} search={Route.useSearch()} />
	),
});
