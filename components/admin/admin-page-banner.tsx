import { SidebarTrigger } from "@/components/ui/sidebar"

/**
 * Branded identity banner for the admin area.
 *
 * Replaces the old slim, plain "Admin Portal" top bar. The decorative long
 * black SVG strip is purely visual (`aria-hidden`); the "GPCC Admin Portal"
 * label is real text in the DOM so it stays readable and accessible. Red
 * over the black is the GPCC brand treatment already used across the site
 * (e.g. sermon play buttons).
 */
export function AdminPageBanner() {
    return (
        <header className="relative shrink-0 overflow-hidden border-b border-black/10">
            {/* Decorative black strip — elongated, modern, understated */}
            <svg
                aria-hidden="true"
                viewBox="0 0 1200 128"
                preserveAspectRatio="none"
                className="block h-24 w-full sm:h-28 lg:h-32"
            >
                <defs>
                    <linearGradient id="gpcc-banner-sheen" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.07" />
                        <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="gpcc-banner-red" x1="0" y1="1" x2="1" y2="0">
                        <stop offset="0%" stopColor="#dc2626" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
                    </linearGradient>
                </defs>
                {/* Base */}
                <rect width="1200" height="128" fill="#0a0b0d" />
                {/* Soft light sheen */}
                <rect width="1200" height="128" fill="url(#gpcc-banner-sheen)" />
                {/* Angled red glow bleeding in from the right */}
                <path d="M 780 0 L 1200 0 L 1200 128 L 940 128 Z" fill="url(#gpcc-banner-red)" />
                {/* Subtle diagonal cuts for a tailored feel */}
                <path d="M 0 128 L 140 128 L 280 0 L 140 0 Z" fill="#ffffff" opacity="0.045" />
                <path d="M 280 128 L 420 128 L 560 0 L 420 0 Z" fill="#ffffff" opacity="0.03" />
                {/* Bottom accent hairline */}
                <rect x="0" y="123" width="1200" height="5" fill="#dc2626" opacity="0.9" />
            </svg>

            {/* Red label layered over the strip */}
            <div className="absolute inset-0 flex items-center gap-3 px-4 sm:px-6 lg:px-10">
                <SidebarTrigger className="shrink-0 text-white hover:bg-white/10 lg:hidden" />
                <div className="flex min-w-0 items-baseline gap-2.5 sm:gap-4">
                    <span className="font-display text-3xl font-bold leading-none tracking-tight text-red-600 sm:text-4xl lg:text-5xl">
                        GPCC
                    </span>
                    <span className="truncate text-[11px] font-semibold uppercase tracking-[0.28em] text-white/85 sm:text-xs lg:text-sm">
                        Admin Portal
                    </span>
                </div>
            </div>
        </header>
    )
}
