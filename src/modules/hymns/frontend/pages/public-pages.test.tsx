// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/frontend/http/api-error";
import type { HymnDto } from "../../contracts/hymn.contracts";
import { publicHymnalApi } from "../api/public-hymnal.api";
import {
	emptyPublicSearch,
	type PublicSearch,
	toPublicHymnQuery,
} from "../public/public-search";
import { PublicHymnPage } from "./public-hymn-page";
import { PublicHymnalPage } from "./public-hymnal-page";

vi.mock("../api/public-hymnal.api", () => ({
	publicHymnalApi: {
		list: vi.fn(),
		get: vi.fn(),
		categories: vi.fn(),
		category: vi.fn(),
		tags: vi.fn(),
	},
}));
vi.mock("@tanstack/react-router", () => ({
	Link: ({
		to,
		params,
		search,
		children,
		className,
	}: {
		to: string;
		params?: { hymnId: string };
		search: unknown;
		children: ReactNode;
		className?: string;
	}) => (
		<a
			href={
				to.replace("$hymnId", params?.hymnId ?? "") +
				"?state=" +
				encodeURIComponent(JSON.stringify(search))
			}
			className={className}
		>
			{children}
		</a>
	),
}));
const categoryId = "11111111-1111-4111-8111-111111111111",
	otherCategory = "22222222-2222-4222-8222-222222222222";
const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
	otherId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const first: HymnDto = {
	id,
	title: "Registro de prueba",
	lyrics: "  Texto de prueba.\n\nSegunda línea.  ",
	originalNumber: 7,
	page: 1,
	categoryId,
	tags: ["todas", "prueba"],
};
let records: HymnDto[];
const clients: QueryClient[] = [];
function mount(ui: ReactNode) {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	clients.push(client);
	return render(
		<QueryClientProvider client={client}>{ui}</QueryClientProvider>,
	);
}
function Catalogue({
	initial = emptyPublicSearch,
}: {
	initial?: PublicSearch;
}) {
	const [search, setSearch] = useState(initial);
	return (
		<PublicHymnalPage
			search={search}
			onChange={(patch) => setSearch((previous) => ({ ...previous, ...patch }))}
		/>
	);
}
beforeEach(() => {
	vi.resetAllMocks();
	records = [
		first,
		{
			...first,
			id: otherId,
			title: "Otro registro",
			originalNumber: 70,
			categoryId: otherCategory,
			tags: ["todas"],
		},
	];
	vi.mocked(publicHymnalApi.list).mockImplementation(async (search) => {
		const query = toPublicHymnQuery(search);
		const items = records.filter(
			(row) =>
				(query.originalNumber === undefined ||
					row.originalNumber === query.originalNumber) &&
				(!query.title ||
					row.title.toLowerCase().includes(query.title.toLowerCase())) &&
				(!query.categoryId || row.categoryId === query.categoryId) &&
				query.tags.every((tag) => row.tags.includes(tag)),
		);
		return {
			items: items.slice((search.page - 1) * 20, search.page * 20),
			total: items.length,
			page: search.page,
			pageSize: 20,
		};
	});
	vi.mocked(publicHymnalApi.get).mockResolvedValue(first);
	vi.mocked(publicHymnalApi.categories).mockResolvedValue({
		items: [
			{ id: categoryId, name: "Alabanza" },
			{ id: otherCategory, name: "Otra categoría" },
		],
		total: 2,
		page: 1,
		pageSize: 10,
	});
	vi.mocked(publicHymnalApi.category).mockImplementation(async (id) => ({
		id,
		name: id === categoryId ? "Alabanza" : "Otra categoría",
	}));
	vi.mocked(publicHymnalApi.tags).mockResolvedValue({
		items: ["prueba", "todas"],
		total: 2,
		page: 1,
		pageSize: 10,
	});
});
afterEach(() => {
	cleanup();
	for (const client of clients) client.clear();
	clients.length = 0;
});
describe("public catalogue", () => {
	it("lists hymns and searches an exact number without any session dependency", async () => {
		const user = userEvent.setup();
		mount(<Catalogue />);
		await screen.findByText("2 himnos");
		await user.type(
			screen.getByRole("textbox", { name: "Buscar por número o título" }),
			"7",
		);
		await user.click(screen.getByRole("button", { name: "Buscar himno" }));
		expect(await screen.findByText("1 himno")).toBeInTheDocument();
		expect(screen.getByText("N.º 7")).toBeInTheDocument();
		expect(screen.queryByText("N.º 70")).not.toBeInTheDocument();
	});
	it("combines category and tag filters and restores all results when cleared", async () => {
		const user = userEvent.setup();
		mount(<Catalogue />);
		await screen.findByText("2 himnos");
		await user.click(screen.getByRole("button", { name: "Mostrar filtros" }));
		await user.selectOptions(screen.getByLabelText("Categoría"), categoryId);
		await screen.findByText("1 himno");
		await user.click(screen.getByRole("checkbox", { name: "prueba" }));
		await waitFor(() =>
			expect(publicHymnalApi.list).toHaveBeenLastCalledWith(
				expect.objectContaining({ categoryId, tags: ["prueba"], page: 1 }),
				expect.any(AbortSignal),
			),
		);
		await user.click(
			screen.getByRole("button", { name: "Limpiar búsqueda y filtros" }),
		);
		expect(await screen.findByText("2 himnos")).toBeInTheDocument();
	});
	it("offers recovery from an empty search", async () => {
		const user = userEvent.setup();
		mount(<Catalogue initial={{ ...emptyPublicSearch, q: "Inexistente" }} />);
		expect(
			await screen.findByText("No encontramos himnos."),
		).toBeInTheDocument();
		await user.click(
			screen.getByRole("button", { name: "Ver todos los himnos" }),
		);
		expect(await screen.findByText("2 himnos")).toBeInTheDocument();
	});
	it("preserves filters in detail links and supports pagination", async () => {
		records = Array.from({ length: 21 }, (_, index) => ({
			...first,
			id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
			title: `Registro ${index}`,
		}));
		const user = userEvent.setup();
		mount(<Catalogue initial={{ ...emptyPublicSearch, tags: ["todas"] }} />);
		await screen.findByText("21 himnos");
		const link = screen.getByRole("link", { name: /Registro 0/ });
		expect(decodeURIComponent(link.getAttribute("href") ?? "")).toContain(
			'"tags":["todas"]',
		);
		await user.click(screen.getByRole("button", { name: "Siguiente" }));
		expect(
			await screen.findByText("21 registros · Página 2 de 2"),
		).toBeInTheDocument();
		expect(screen.getByText("Registro 20")).toBeInTheDocument();
	});
	it("shows retry when the endpoint fails", async () => {
		vi.mocked(publicHymnalApi.list).mockRejectedValue(
			new Error("Sin conexión de prueba."),
		);
		mount(<Catalogue />);
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Sin conexión de prueba.",
		);
		expect(
			screen.getByRole("button", { name: "Reintentar" }),
		).toBeInTheDocument();
	});
});
describe("public hymn reader", () => {
	it("renders the exact plain text and lets the visitor increase its size", async () => {
		const user = userEvent.setup();
		const { container } = mount(
			<PublicHymnPage
				id={id}
				search={{
					...emptyPublicSearch,
					q: "Registro",
					tags: ["todas"],
					page: 2,
				}}
			/>,
		);
		expect(
			await screen.findByRole("heading", { name: first.title }),
		).toBeInTheDocument();
		const lyrics = screen.getByRole("region", { name: "Letra del himno" });
		expect(lyrics.textContent).toBe(first.lyrics);
		expect(lyrics).toHaveClass("whitespace-pre-wrap");
		await user.click(
			screen.getByRole("button", { name: "Aumentar tamaño de letra" }),
		);
		expect(lyrics).toHaveStyle({ fontSize: "22px" });
		expect(
			decodeURIComponent(
				screen
					.getByRole("link", { name: "Volver al himnario" })
					.getAttribute("href") ?? "",
			),
		).toContain('"page":2');
		expect(container.querySelector("script")).toBeNull();
	});
	it("shows a helpful message for a removed hymn", async () => {
		vi.mocked(publicHymnalApi.get).mockRejectedValue(
			new ApiError("HYMN_NOT_FOUND", "No existe", 404),
		);
		mount(<PublicHymnPage id={id} search={emptyPublicSearch} />);
		expect(
			await screen.findByText("Este himno no está disponible."),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Volver al himnario" }),
		).toBeInTheDocument();
	});
	it("supports hymns without an original number", async () => {
		vi.mocked(publicHymnalApi.get).mockResolvedValue({
			...first,
			originalNumber: null,
		});
		mount(<PublicHymnPage id={id} search={emptyPublicSearch} />);
		expect(await screen.findByText("Himno sin número")).toBeInTheDocument();
	});
});
