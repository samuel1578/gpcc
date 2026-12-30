import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

/** Starts 32px below the fixed header. */
export function AlbumShell({ children }: { children: ReactNode }) {
    return (
        <section className="min-h-screen pb-20 md:pb-28 pt-[calc(var(--header-height)+32px)]">
            <div className="mx-auto max-w-7xl px-6">
                <Link
                    href="/gallery"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted transition-colors hover:text-ink max-lg:text-white/80 max-lg:hover:text-white"
                >
                    <ChevronLeft className="h-4 w-4 text-red-600" aria-hidden /> Back to Gallery
                </Link>
                {children}
            </div>
        </section>
    )
}
