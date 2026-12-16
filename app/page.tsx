import Link from "next/link";

const closetLooks = [
	{ title: "Relaxed elegance", note: "For the office", tone: "bg-[#DCD8D2]" },
	{ title: "Soft structure", note: "For colder days", tone: "bg-[#A6B7C5]" },
	{ title: "A little color", note: "For the weekend", tone: "bg-[#344552]" },
];

export default function Home() {
	return (
		<main className="min-h-screen bg-[#DCE7F0] text-[#292D31]">
			<header className="border-b border-[#A6B7C5]/50 bg-[#F7F5EE]/90">
				<div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
					<Link
						href="/"
						className="font-serif text-xl font-semibold italic"
					>
						Closet Notes.
					</Link>
					<nav className="flex items-center gap-5 text-sm">
						<Link
							href="/inventory"
							className="hover:text-[#344552]"
						>
							Wardrobe
						</Link>
						<Link
							href="/inspiration"
							className="hover:text-[#344552]"
						>
							Inspiration
						</Link>
						<Link
							href="/login"
							aria-label="Account"
							className="flex h-8 w-8 items-center justify-center rounded-full border border-[#344552] bg-[#F7F5EE] text-xs"
						>
							CN
						</Link>
					</nav>
				</div>
			</header>

			<div className="mx-auto max-w-6xl px-5 py-8 lg:px-8 lg:py-12">
				<section className="grid items-start gap-8 border-b border-[#A6B7C5]/60 pb-10 md:grid-cols-[1fr_0.95fr]">
					<div className="pt-3">
						<p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-[#344552]">
							Today
						</p>
						<h1 className="font-serif text-4xl leading-tight md:text-5xl">
							What are we wearing today?
						</h1>
						<p className="mt-4 max-w-md leading-7 text-[#344552]">
							Rediscover your wardrobe and find an outfit that feels like you.
						</p>

						<div className="mt-7 max-w-md">
							<label
								htmlFor="styling-request"
								className="sr-only"
							>
								Describe what you want to wear
							</label>
							<input
								id="styling-request"
								placeholder="Something cozy but sophisticated for work…"
								className="w-full rounded border border-[#A6B7C5] bg-[#F7F5EE] px-4 py-3.5 text-sm outline-none transition focus:border-[#344552]"
							/>
							<Link
								href="/login"
								className="mt-3 flex w-full items-center justify-center rounded bg-[#344552] px-4 py-3 text-sm font-medium text-[#F7F5EE] transition hover:bg-[#292D31]"
							>
								Style me
							</Link>
						</div>
					</div>

					<div className="grid h-[440px] grid-cols-2 grid-rows-2 gap-3">
						<div className="row-span-2 overflow-hidden rounded-sm bg-[#F7F5EE]">
							<div className="flex h-full items-end bg-[linear-gradient(150deg,#F7F5EE_0%,#DCD8D2_100%)] p-4">
								<span className="text-xs text-[#344552]">
									Suggested look
								</span>
							</div>
						</div>
						<div className="overflow-hidden rounded-sm bg-[#F7F5EE]">
							<div className="flex h-full items-end bg-[linear-gradient(160deg,#F7F5EE_0%,#DCE7F0_100%)] p-3">
								<span className="text-xs text-[#344552]">
									A recent favorite
								</span>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="rounded-sm bg-[#DCD8D2]" />
							<div className="rounded-sm bg-[#A6B7C5]/70" />
						</div>
					</div>
				</section>

				<section className="py-10">
					<div className="mb-6 flex items-end justify-between">
						<div>
							<p className="mb-2 text-xs font-medium uppercase tracking-[0.22em] text-[#344552]">
								Everyday ideas
							</p>
							<h2 className="font-serif text-3xl italic">
								From your closet.
							</h2>
						</div>
						<Link
							href="/inventory"
							className="text-sm underline underline-offset-4"
						>
							View wardrobe
						</Link>
					</div>

					<div className="grid gap-4 sm:grid-cols-3">
						{closetLooks.map((look) => (
							<article key={look.title}>
								<div
									className={`aspect-[4/5] overflow-hidden rounded-sm ${look.tone}`}
								>
									<div className="h-full bg-[linear-gradient(145deg,transparent_45%,rgba(247,245,238,0.28)_46%,transparent_47%)]" />
								</div>
								<h3 className="mt-3 text-base font-semibold">
									{look.title}
								</h3>
								<p className="mt-1 text-sm text-[#344552]">
									{look.note}
								</p>
							</article>
						))}
					</div>
				</section>

				<Link
					href="/outfits"
					className="group flex items-center gap-4 border-t border-[#A6B7C5]/60 py-6"
				>
					<div className="h-16 w-16 flex-none rounded-sm bg-[#DCD8D2]" />
					<div className="min-w-0 flex-1">
						<h2 className="font-serif text-2xl">
							Your style journal
						</h2>
						<p className="mt-1 text-sm text-[#344552]">
							Look back at what you’ve worn and discover what’s changing
							about your personal style.
						</p>
					</div>
					<span className="text-xl transition-transform group-hover:translate-x-1">
						→
					</span>
				</Link>
			</div>
		</main>
	);
}
