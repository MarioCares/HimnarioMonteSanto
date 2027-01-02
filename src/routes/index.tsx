import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({ component: HomePage });
function HomePage() {
	return (
		<main className="mx-auto grid max-w-6xl items-center gap-14 px-6 py-20 md:min-h-[72vh] md:grid-cols-[1.2fr_1fr] md:py-28">
			<div>
				<p className="eyebrow">Nuestra voz, nuestra alabanza</p>
				<h1 className="mt-5 font-display text-6xl leading-[1.05] tracking-tight sm:text-7xl">
					Himnario
					<br />
					<span className="text-primary">MonteSanto.</span>
				</h1>
				<p className="mt-7 max-w-md text-lg leading-relaxed text-muted-foreground">
					Un espacio para la alabanza y la comunidad. Encuentra nuestros himnos
					y consulta sus letras cuando quieras.
				</p>
				<Button asChild className="mt-9">
					<Link to="/himnario" search={{ q: "", tags: [], page: 1 }}>
						Explorar himnario
						<ArrowUpRight size={17} aria-hidden="true" />
					</Link>
				</Button>
			</div>
			<div className="relative flex min-h-80 flex-col items-center justify-center overflow-hidden rounded-[2rem] border border-border bg-[#e6eadd] px-8 py-16 text-center sm:min-h-96">
				<div
					aria-hidden="true"
					className="absolute -right-20 -top-24 size-80 rounded-full border border-primary/10"
				/>
				<div
					aria-hidden="true"
					className="absolute -bottom-28 -left-16 size-80 rounded-full border border-primary/10"
				/>
				<BookOpen
					size={48}
					strokeWidth={1.25}
					aria-hidden="true"
					className="mb-7 text-primary"
				/>
				<p className="font-display text-3xl leading-snug text-primary">
					Un mismo sentir.
					<br />
					Una misma voz.
				</p>
				<span className="mt-8 text-[0.65rem] font-semibold uppercase tracking-[0.24em] text-primary/70">
					MonteSanto
				</span>
			</div>
		</main>
	);
}
