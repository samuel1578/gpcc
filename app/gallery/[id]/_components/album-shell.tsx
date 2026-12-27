import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

/** Top padding is the fixed header's height at each breakpoint (site-header.tsx) plus 32px. */
export function AlbumShell({ children }: { children: ReactNode }) {
    return (
        <section className="min-h-screen pb-20 md:pb-28 pt-[104px] lg:pt-[112px] xl:pt-[124px] 2xl:pt-[132px] min-[2200px]:pt-[140px]">
            <div className="mx-auto max-w-7xl px-6">
                <Link
                    href="/gallery"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted transition-colors hover:text-ink"
                >
                    <ChevronLeft className="h-4 w-4 text-red-600" aria-hidden /> Back to Gallery
                </Link>
                {children}
            </div>
        </section>
    )
}
