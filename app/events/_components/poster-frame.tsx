import type { CSSProperties, ReactNode } from "react"
import { Calendar, Sparkles } from "lucide-react"
import type { ImageSize } from "@/lib/image-size"
import { cn } from "@/lib/utils"

/** Used while the real size is unknown. The poster is then fitted inside, never cropped. */
const FALLBACK_RATIO = 3 / 4

/** Tall posters shrink to this height; their width follows. */
const MAX_HEIGHT = "clamp(420px, 80svh, 760px)"

interface PosterFrameProps {
    src?: string | null
    alt: string
    /** Reserves the exact space before the image loads. */
    size: ImageSize | null
    /** Shown above the poster, so it never covers the artwork. */
    badge?: string | null
    theme: "light" | "dark"
    /** Wraps the framed poster, for example in a button. */
    wrap?: (poster: ReactNode) => ReactNode
}

export function PosterFrame({ src, alt, size, badge, theme, wrap }: PosterFrameProps) {
    const isDark = theme === "dark"
    const ratio = size ? size.width / size.height : FALLBACK_RATIO
    const style: CSSProperties = {
        width: src ? `min(100%, calc(${MAX_HEIGHT} * ${ratio}))` : "min(100%, 420px)",
    }

    const poster = (
        <span
            style={{ aspectRatio: ratio }}
            className={cn(
                "flex w-full items-center justify-center overflow-hidden rounded-xl ring-1",
                isDark
                    ? "bg-white/5 text-white/40 shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-white/10"
                    : "bg-white text-ink-muted/40 shadow-[var(--shadow-soft)] ring-black/5",
            )}
        >
            {src ? <img src={src} alt={alt} className="h-full w-full object-contain" /> : <Calendar className="h-16 w-16" />}
        </span>
    )

    return (
        <div style={style}>
            {badge && (
                <span className="mb-3 inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white shadow-md">
                    <Sparkles className="h-3 w-3" /> {badge}
                </span>
            )}
            {src && wrap ? wrap(poster) : poster}
        </div>
    )
}
