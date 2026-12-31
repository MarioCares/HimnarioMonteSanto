// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "./login-form";

afterEach(cleanup);
describe("login form", () => {
	it("prevents requests when input is invalid", async () => {
		const submit = vi.fn();
		render(<LoginForm onSubmit={submit} />);
		await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));
		expect(
			await screen.findByText("Ingresa un correo válido."),
		).toBeInTheDocument();
		expect(screen.getByText("Ingresa tu contraseña.")).toBeInTheDocument();
		expect(submit).not.toHaveBeenCalled();
	});
	it("submits normalized credentials and surfaces server errors", async () => {
		const submit = vi
			.fn()
			.mockRejectedValue(new Error("Credenciales inválidas."));
		render(<LoginForm onSubmit={submit} />);
		await userEvent.type(
			screen.getByLabelText("Correo electrónico"),
			"MARIO@example.com",
		);
		await userEvent.type(screen.getByLabelText("Contraseña"), "test-password");
		await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Credenciales inválidas.",
		);
		expect(submit).toHaveBeenCalledWith({
			email: "mario@example.com",
			password: "test-password",
		});
	});
});
