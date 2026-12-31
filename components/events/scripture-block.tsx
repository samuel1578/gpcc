import type { Event } from "@/lib/types/database"
import { cn } from "@/lib/utils"

interface ScriptureBlockProps {
    event: Pick<Event, "scripture" | "scripture_text" | "scripture_translation">
    theme: "light" | "dark"
}

/** The verse with its reference, or the reference alone. Nothing if there is neither. */
export function ScriptureBlock({ event, theme }: ScriptureBlockProps) {
    const reference = event.scripture?.trim()
    // Quote marks are added below, so any typed around the verse would show twice.
    const verse = event.scripture_text?.trim().replace(/^["“”]+|["“”]+$/g, "").trim()
    const translation = event.scripture_translation?.trim()
    if (!reference && !verse) return null

    const isDark = theme === "dark"
    return (
        <figure
            className={cn(
                "flex flex-col items-start gap-5 rounded-2xl border p-6 sm:p-8 lg:flex-row lg:items-center lg:gap-8",
                isDark ? "border-white/10 bg-white/5 text-white shadow-xl" : "border-black/5 bg-white text-ink shadow-sm",
            )}
        >
            {/* A mask, so the black drawing takes the text colour. The file has empty space above and below. */}
            <span
                aria-hidden
                className="block aspect-[512/264] w-[84px] shrink-0 bg-current [mask:url(/images/media/bible.png)_center/100%_auto_no-repeat] lg:w-[150px]"
            />
            <div className="min-w-0 space-y-3">
                {verse ? (
                    <>
                        <blockquote className="whitespace-pre-line break-words font-display text-xl font-medium italic leading-relaxed sm:text-2xl">
                            “{verse}”
                        </blockquote>
                        {(reference || translation) && (
                            <figcaption className="break-words font-semibold">
                                {reference}
                                {translation && (
                                    <span className={cn("font-normal", isDark ? "text-white/70" : "text-ink-muted")}>
                                        {reference && " · "}{translation}
                                    </span>
                                )}
                            </figcaption>
                        )}
                    </>
                ) : (
                    <p className="break-words font-display text-xl font-semibold leading-relaxed sm:text-2xl">{reference}</p>
                )}
            </div>
        </figure>
    )
}
