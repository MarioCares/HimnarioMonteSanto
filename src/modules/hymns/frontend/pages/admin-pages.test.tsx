// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CategoryDto } from "../../contracts/category.contracts";
import type { HymnDto } from "../../contracts/hymn.contracts";
import { categoriesApi, hymnsApi } from "../api/catalog.api";
import { CategoryPicker } from "../components/category-picker";
import { CategoriesAdminPage } from "./categories-admin-page";
import { HymnsAdminPage } from "./hymns-admin-page";

vi.mock("../api/catalog.api", () => ({
	categoriesApi: {
		list: vi.fn(),
		get: vi.fn(),
		create: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
	},
	hymnsApi: {
		list: vi.fn(),
		get: vi.fn(),
		create: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
	},
}));
const categoryId = "11111111-1111-4111-8111-111111111111";
const hymnId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
let categories: CategoryDto[];
let hymns: HymnDto[];
const clients: QueryClient[] = [];
function mount(ui: React.ReactNode) {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	clients.push(client);
	return render(
		<QueryClientProvider client={client}>{ui}</QueryClientProvider>,
	);
}
beforeEach(() => {
	vi.resetAllMocks();
	categories = [];
	hymns = [];
	vi.mocked(categoriesApi.list).mockImplementation(async (query) => {
		const items = categories.filter((item) =>
			item.name.toLowerCase().includes(query.search?.toLowerCase() ?? ""),
		);
		return {
			items: items.slice(
				(query.page - 1) * query.pageSize,
				query.page * query.pageSize,
			),
			total: items.length,
			page: query.page,
			pageSize: query.pageSize,
		};
	});
	vi.mocked(categoriesApi.get).mockImplementation(async (id) => {
		const found = categories.find((item) => item.id === id);
		if (!found) throw new Error("No existe.");
		return found;
	});
	vi.mocked(categoriesApi.create).mockImplementation(async (input) => {
		const item = { id: categoryId, ...input };
		categories.push(item);
		return item;
	});
	vi.mocked(categoriesApi.update).mockImplementation(async (id, input) => {
		const item = { id, ...input };
		categories = categories.map((old) => (old.id === id ? item : old));
		return item;
	});
	vi.mocked(categoriesApi.delete).mockImplementation(async (id) => {
		categories = categories.filter((item) => item.id !== id);
	});
	vi.mocked(hymnsApi.list).mockImplementation(async (query) => ({
		items: hymns,
		total: hymns.length,
		page: query.page,
		pageSize: query.pageSize,
	}));
	vi.mocked(hymnsApi.get).mockImplementation(async (id) => {
		const found = hymns.find((item) => item.id === id);
		if (!found) throw new Error("No existe.");
		return found;
	});
	vi.mocked(hymnsApi.create).mockImplementation(async (input) => {
		const item = {
			id: hymnId,
			...input,
			originalNumber: input.originalNumber ?? null,
			tags: input.tags ?? [],
		};
		hymns.push(item);
		return item;
	});
	vi.mocked(hymnsApi.update).mockImplementation(async (id, input) => {
		const index = hymns.findIndex((item) => item.id === id);
		const item = { ...hymns[index], ...input } as HymnDto;
		hymns[index] = item;
		return item;
	});
	vi.mocked(hymnsApi.delete).mockImplementation(async (id) => {
		hymns = hymns.filter((item) => item.id !== id);
	});
});
afterEach(() => {
	cleanup();
	for (const client of clients) client.clear();
	clients.length = 0;
});
describe("administration forms and lists", () => {
	it("creates, renames and deletes a category only after confirmation", async () => {
		const user = userEvent.setup();
		mount(<CategoriesAdminPage userId="admin" />);
		expect(
			await screen.findByText("Aún no hay categorías."),
		).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Nueva categoría" }));
		await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
		expect(
			await screen.findByText("Ingresa el nombre de la categoría."),
		).toBeInTheDocument();
		expect(categoriesApi.create).not.toHaveBeenCalled();
		await user.type(screen.getByLabelText("Nombre"), "Nueva");
		await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
		expect(
			await screen.findByRole("button", { name: "Editar Nueva" }),
		).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Editar Nueva" }));
		const input = await screen.findByLabelText("Nombre");
		expect(input).toHaveValue("Nueva");
		await user.clear(input);
		await user.type(input, "Renombrada");
		await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
		await user.click(
			await screen.findByRole("button", { name: "Eliminar Renombrada" }),
		);
		expect(categoriesApi.delete).not.toHaveBeenCalled();
		await user.click(screen.getByRole("button", { name: "Cancelar" }));
		expect(categoriesApi.delete).not.toHaveBeenCalled();
		await user.click(
			screen.getByRole("button", { name: "Eliminar Renombrada" }),
		);
		await user.click(
			screen.getByRole("button", { name: "Eliminar definitivamente" }),
		);
		expect(
			await screen.findByText("Aún no hay categorías."),
		).toBeInTheDocument();
		expect(categoriesApi.delete).toHaveBeenCalledWith(
			categoryId,
			expect.anything(),
		);
	});
	it("keeps a category in use visible and shows the server conflict", async () => {
		categories = [{ id: categoryId, name: "En uso" }];
		vi.mocked(categoriesApi.delete).mockRejectedValue(
			new Error("La categoría tiene himnos asociados."),
		);
		const user = userEvent.setup();
		mount(<CategoriesAdminPage userId="admin" />);
		await user.click(
			await screen.findByRole("button", { name: "Eliminar En uso" }),
		);
		await user.click(
			screen.getByRole("button", { name: "Eliminar definitivamente" }),
		);
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"La categoría tiene himnos asociados.",
		);
		expect(screen.getByRole("dialog")).toBeInTheDocument();
	});
	it("creates and edits a hymn, preserving line breaks and clearing optional fields", async () => {
		categories = [{ id: categoryId, name: "Categoría de prueba" }];
		const user = userEvent.setup();
		mount(<HymnsAdminPage userId="admin" />);
		await screen.findByText("Aún no hay himnos.");
		await user.click(screen.getByRole("button", { name: "Nuevo himno" }));
		await user.click(screen.getByRole("button", { name: "Guardar himno" }));
		expect(hymnsApi.create).not.toHaveBeenCalled();
		expect(await screen.findByText("Ingresa el título.")).toBeInTheDocument();
		await user.type(screen.getByLabelText("Título"), "Registro de prueba");
		await user.type(screen.getByLabelText("Página"), "12");
		await user.type(screen.getByLabelText("Número original (opcional)"), "8");
		const dialog = within(screen.getByRole("dialog"));
		await user.selectOptions(dialog.getByLabelText("Categoría"), categoryId);
		await user.type(
			screen.getByLabelText("Letra"),
			"Texto de prueba.\nSegunda línea.",
		);
		await user.type(
			screen.getByLabelText("Etiquetas (una por línea)"),
			"primera\nsegunda",
		);
		await user.click(screen.getByRole("button", { name: "Guardar himno" }));
		await user.click(
			await screen.findByRole("button", { name: "Editar Registro de prueba" }),
		);
		expect(await screen.findByLabelText("Letra")).toHaveValue(
			"Texto de prueba.\nSegunda línea.",
		);
		await user.clear(screen.getByLabelText("Número original (opcional)"));
		await user.clear(screen.getByLabelText("Etiquetas (una por línea)"));
		await user.click(screen.getByRole("button", { name: "Guardar himno" }));
		await waitFor(() =>
			expect(hymnsApi.update).toHaveBeenCalledWith(
				hymnId,
				expect.objectContaining({
					originalNumber: null,
					tags: [],
					lyrics: "Texto de prueba.\nSegunda línea.",
				}),
			),
		);
		await waitFor(() =>
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
		);
		await user.click(
			screen.getByRole("button", { name: "Eliminar Registro de prueba" }),
		);
		await user.click(
			screen.getByRole("button", { name: "Eliminar definitivamente" }),
		);
		expect(await screen.findByText("Aún no hay himnos.")).toBeInTheDocument();
	});
	it("keeps entered values after a save fails", async () => {
		vi.mocked(categoriesApi.create).mockRejectedValue(
			new Error("Ya existe una categoría con ese nombre."),
		);
		const user = userEvent.setup();
		mount(<CategoriesAdminPage userId="admin" />);
		await user.click(screen.getByRole("button", { name: "Nueva categoría" }));
		await user.type(screen.getByLabelText("Nombre"), "Duplicada");
		await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
		expect(await screen.findByRole("alert")).toHaveTextContent("Ya existe");
		expect(screen.getByLabelText("Nombre")).toHaveValue("Duplicada");
	});
	it("pages and searches categories on the server rather than filtering a partial list", async () => {
		categories = Array.from({ length: 21 }, (_, index) => ({
			id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
			name: `Categoría ${index}`,
		}));
		const user = userEvent.setup();
		mount(<CategoriesAdminPage userId="admin" />);
		await screen.findByText("21 registros · Página 1 de 2");
		await user.click(screen.getByRole("button", { name: "Siguiente" }));
		expect(
			await screen.findByText("21 registros · Página 2 de 2"),
		).toBeInTheDocument();
		await user.type(
			screen.getByRole("textbox", { name: "Buscar por nombre" }),
			"Categoría 20",
		);
		await user.click(screen.getByRole("button", { name: "Buscar" }));
		expect(
			await screen.findByText("1 registro · Página 1 de 1"),
		).toBeInTheDocument();
		expect(categoriesApi.list).toHaveBeenCalledWith(
			{ page: 1, pageSize: 20, search: "Categoría 20" },
			expect.any(AbortSignal),
		);
	});
});

describe("category picker across multiple pages", () => {
	it("keeps an existing selection visible outside the loaded page and when searching", async () => {
		categories = Array.from({ length: 105 }, (_, index) => ({
			id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
			name: `Grupo ${index}`,
		}));
		const selected = categories[104];
		if (!selected) throw new Error("Missing fixture");
		const user = userEvent.setup();
		const change = vi.fn();
		mount(
			<CategoryPicker userId="admin" value={selected.id} onChange={change} />,
		);
		expect(
			await screen.findByRole("option", { name: "Grupo 104" }),
		).toBeInTheDocument();
		expect(screen.getByRole("combobox")).toHaveValue(selected.id);
		await user.click(screen.getByRole("button", { name: "Siguiente" }));
		expect(
			await screen.findByText("105 registros · Página 2 de 6"),
		).toBeInTheDocument();
		await user.type(
			screen.getByRole("textbox", { name: "Buscar categorías disponibles" }),
			"Grupo 103",
		);
		expect(
			await screen.findByRole("option", { name: "Grupo 103" }),
		).toBeInTheDocument();
		expect(screen.getByRole("combobox")).toHaveValue(selected.id);
		await user.selectOptions(
			screen.getByRole("combobox"),
			categories[103]?.id ?? "",
		);
		expect(change).toHaveBeenCalledWith(categories[103]?.id);
	});
});
