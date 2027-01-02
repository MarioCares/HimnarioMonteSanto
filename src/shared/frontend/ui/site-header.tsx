import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";

export function SiteHeader() {
	return (
		<header className="border-b border-border">
			<div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
				<Link
					to="/"
					className="flex items-center gap-3"
					aria-label="Himnario MonteSanto, inicio"
				>
					<span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
						<BookOpen size={21} aria-hidden="true" />
					</span>
					<span className="text-base font-semibold tracking-tight">
						MonteSanto
						<span className="ml-2 hidden text-xs font-normal text-muted-foreground sm:inline">
							Himnario
						</span>
					</span>
				</Link>
				<nav
					aria-label="Navegación principal"
					className="flex items-center gap-4 sm:gap-6"
				>
					<Link
						to="/himnario"
						search={{ q: "", tags: [], page: 1 }}
						className="text-sm font-medium text-primary underline-offset-4 hover:underline"
					>
						Himnario
					</Link>
					<Link
						to="/cuenta"
						className="whitespace-nowrap text-sm font-medium underline-offset-4 hover:underline"
					>
						Mi cuenta
					</Link>
				</nav>
			</div>
		</header>
	);
}
