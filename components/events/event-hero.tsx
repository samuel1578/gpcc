"use client"

import { useCallback, useState, type CSSProperties, type ReactNode } from "react"
import Link from "next/link"
import { MapPin } from "lucide-react"
import { FlyerLightbox } from "@/components/events/flyer-lightbox"
import { getEventColours } from "@/lib/event-colours"
import { getEventDateDisplay, parseEventDate } from "@/lib/event-dates"
import { getTitleScale, type HeroButton, type HeroEvent, type HeroPhoto } from "@/lib/event-hero"
import type { ImageSize } from "@/lib/image-size"
import { cn } from "@/lib/utils"

/** Loaded instead of the phone photo on wide screens. */
const EMPTY_IMAGE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="
/** Used until the flyer's real size is known. It is then fitted inside, never cropped. */
const FALLBACK_RATIO = 16 / 9

interface EventHeroProps {
    event: HeroEvent
    /** Reserves the flyer's space before it loads. */
    flyerSize: ImageSize | null
    /** Shown on phones and tablets only. */
    photo: HeroPhoto | null
    button: HeroButton | null
    /** "auto" follows the screen: desktop from 1024px. The others are for the admin preview. */
    layout?: "auto" | "desktop" | "phone"
    /** Shown above the title, such as a link back to the list. */
    top?: ReactNode
}

/**
 * The hero of an event page. `wide:` is its desktop layout (see globals.css),
 * and sizes in cqw follow the hero's own width, so a scaled preview matches the page.
 */
export function EventHero({ event, flyerSize, photo, button, layout = "auto", top }: EventHeroProps) {
    const [failedPhoto, setFailedPhoto] = useState<string | null>(null)
    const [failedFlyer, setFailedFlyer] = useState<string | null>(null)

    const colours = getEventColours(event)
    const shownPhoto = photo && layout !== "desktop" && photo.url !== failedPhoto ? photo : null
    const flyer = event.cover_image && event.cover_image !== failedFlyer ? event.cover_image : null

    return (
        <section
            data-hero-layout={layout}
            style={{ containerType: "inline-size", color: colours.text, "--hero-text": colours.text } as CSSProperties}
            className="relative isolate pt-[var(--hero-top,var(--header-height))]"
        >
            {/* Direct child of the marked section, so `wide:` applies from here down. */}
            <div>
                <div
                    aria-hidden
                    style={{ backgroundColor: colours.background }}
                    className={cn(
                        "absolute inset-x-0 bottom-0 top-0 -z-10 wide:[clip-path:polygon(0_0,100%_0,100%_calc(100%-5cqw),0_100%)]",
                        !shownPhoto && "[clip-path:polygon(0_0,100%_0,100%_calc(100%-5cqw),0_100%)]",
                        // Under the flyer the slanted edge is about 3.4cqw higher than on the left.
                        flyer && "wide:bottom-[max(0px,calc(110px-3.4cqw))]",
                    )}
                />

                {shownPhoto && <PhonePhoto key={shownPhoto.url} photo={shownPhoto} always={layout === "phone"} onError={setFailedPhoto} />}

                <div
                    className={cn(
                        "mx-auto max-w-[1400px] px-[clamp(1.25rem,3cqw,2.5rem)] pt-6",
                        shownPhoto ? "pb-10" : "pb-[calc(5cqw+2.5rem)]",
                        flyer ? "wide:pb-0" : "wide:pb-[calc(5cqw+3rem)]",
                    )}
                >
                    {top && <div className="mb-5">{top}</div>}

                    <div className={cn("flex flex-col gap-8", flyer && "wide:grid wide:grid-cols-[minmax(0,37fr)_minmax(0,63fr)] wide:gap-[4cqw]")}>
                        <HeroText
                            event={event}
                            accentText={colours.accentText}
                            hasPhoto={shownPhoto !== null}
                            hasFlyer={flyer !== null}
                            button={button && (
                                <HeroLink button={button} style={{ backgroundColor: colours.accent, color: colours.onAccent }} />
                            )}
                        />
                        {flyer && (
                            <div className={cn("flex justify-center wide:order-none wide:items-end wide:justify-end", !shownPhoto && "order-first")}>
                                <Flyer key={flyer} src={flyer} alt={event.title} size={flyerSize} onError={setFailedFlyer} />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    )
}

interface HeroTextProps {
    event: HeroEvent
    accentText: string
    hasPhoto: boolean
    hasFlyer: boolean
    button: ReactNode
}

function HeroText({ event, accentText, hasPhoto, hasFlyer, button }: HeroTextProps) {
    return (
        <div
            className={cn(
                "flex min-w-0 flex-col gap-4",
                hasFlyer
                    // Ends just above the slanted edge, which is lower here than under the flyer.
                    ? "wide:justify-center wide:gap-[clamp(8px,2svh,20px)] wide:pb-[calc(134px-1.55cqw)]"
                    // Without a flyer the date takes its place on the right.
                    : "wide:grid wide:grid-cols-[minmax(0,1fr)_auto] wide:content-center wide:items-start wide:gap-x-[5cqw] wide:gap-y-[clamp(8px,2.4svh,24px)]",
            )}
        >
            <HeroDate
                event={event}
                accentText={accentText}
                isSmall={hasPhoto}
                className={cn("wide:order-none", hasPhoto && "order-3", !hasFlyer && "wide:col-start-2 wide:row-span-4 wide:row-start-1")}
            />
            <h1
                style={{ "--title-scale": getTitleScale(event.title) } as CSSProperties}
                className={cn(
                    "font-display text-balance break-words lining-nums text-[max(26px,calc(clamp(34px,9cqw,54px)*var(--title-scale)))] font-bold leading-[1.05] tracking-tight wide:order-none",
                    hasPhoto && "order-1",
                    hasFlyer
                        ? "wide:text-[max(22px,calc(min(3.9cqw,8.5svh,72px)*var(--title-scale)))]"
                        : "wide:col-start-1 wide:text-[max(26px,calc(min(5.6cqw,12svh,104px)*var(--title-scale)))]",
                )}
            >
                {event.title || "Untitled event"}
            </h1>
            {event.theme && (
                <p className={cn("font-display text-pretty break-words text-[clamp(20px,5.4cqw,26px)] font-medium italic leading-[1.25] wide:order-none wide:text-[clamp(17px,min(1.8cqw,3.6svh),30px)]", hasPhoto && "order-2", !hasFlyer && "wide:col-start-1")}>
                    {event.theme}
                </p>
            )}
            {event.venue && (
                <p className={cn("flex items-start gap-2.5 font-medium wide:order-none", hasPhoto && "order-4", !hasFlyer && "wide:col-start-1")}>
                    <MapPin aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
                    <span className="min-w-0 break-words">{event.venue}</span>
                </p>
            )}
            {button && <div className={cn("pt-1 wide:order-none", hasPhoto && "order-5", !hasFlyer && "wide:col-start-1")}>{button}</div>}
        </div>
    )
}

interface HeroDateProps {
    event: HeroEvent
    accentText: string
    isSmall: boolean
    className?: string
}

function HeroDate({ event, accentText, isSmall, className }: HeroDateProps) {
    const date = getEventDateDisplay(event.start_date, event.end_date)
    if (date.kind === "unknown") return <p className={cn("text-lg font-medium", className)}>Date to be announced</p>

    const start = parseEventDate(event.start_date)?.iso
    if (date.kind === "range") {
        return (
            <p className={cn("font-display text-[clamp(28px,8cqw,44px)] font-semibold lining-nums leading-[1.1] wide:text-[clamp(26px,min(3.1cqw,6.4svh),56px)]", className)}>
                <time dateTime={start} className="block">{date.from} –</time>
                <time dateTime={parseEventDate(event.end_date)?.iso} className="block" style={{ color: accentText }}>{date.to}</time>
            </p>
        )
    }
    return (
        <p className={cn("font-display font-semibold lining-nums", className)}>
            <time dateTime={start}>
                <span
                    className={cn(
                        "block whitespace-nowrap leading-[0.85] tracking-tight wide:text-[clamp(72px,min(11cqw,17svh),200px)]",
                        isSmall ? "text-[clamp(52px,15cqw,72px)]" : "text-[clamp(72px,24cqw,120px)]",
                    )}
                >
                    {date.days}
                </span>
                {" "}
                <span
                    className="mt-2 block text-[clamp(22px,6cqw,30px)] leading-tight wide:text-[clamp(20px,min(2.1cqw,4.4svh),38px)]"
                    style={{ color: accentText }}
                >
                    {date.month}
                </span>
            </time>
        </p>
    )
}

function HeroLink({ button, style }: { button: HeroButton; style: CSSProperties }) {
    const className = "inline-flex min-h-12 max-w-full items-center justify-center rounded-xl px-7 py-3 text-center font-semibold shadow-lg shadow-black/10 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--hero-text)]"

    if (button.href.startsWith("/")) {
        return <Link href={button.href} className={className} style={style}>{button.label}</Link>
    }
    return (
        <a
            href={button.href}
            className={className}
            style={style}
            {...(/^https?:/i.test(button.href) && { target: "_blank", rel: "noopener noreferrer" })}
        >
            {button.label}
        </a>
    )
}

/** Checks the image once it is in the page: its events may have fired before React was ready to hear them. */
function useImageStatus(onLoad: (image: HTMLImageElement) => void, onError: () => void) {
    return useCallback((image: HTMLImageElement | null) => {
        if (!image?.complete) return
        if (image.naturalWidth === 0) onError()
        else onLoad(image)
        // No dependencies: only the first render matters, and later changes arrive as events.
    }, [])
}

interface PhonePhotoProps {
    photo: HeroPhoto
    /** Load it on any screen, for the admin preview. */
    always: boolean
    onError: (url: string) => void
}

function PhonePhoto({ photo, always, onError }: PhonePhotoProps) {
    const fail = () => onError(photo.url)
    const ref = useImageStatus(() => {}, fail)
    const srcSet = photo.sources.length > 0 ? photo.sources.map(({ url, width }) => `${url} ${width}w`).join(", ") : photo.url

    return (
        <div className="relative h-[340px] overflow-hidden wide:hidden">
            <picture>
                <source media={always ? undefined : "(max-width: 1023.98px)"} srcSet={srcSet} sizes="100vw" />
                <img
                    ref={ref}
                    src={always ? photo.url : EMPTY_IMAGE}
                    alt=""
                    fetchPriority="high"
                    onError={fail}
                    style={{ objectPosition: `${photo.focalX}% ${photo.focalY}%` }}
                    className="h-full w-full object-cover"
                />
            </picture>
        </div>
    )
}

interface FlyerProps {
    src: string
    alt: string
    size: ImageSize | null
    onError: (src: string) => void
}

function Flyer({ src, alt, size, onError }: FlyerProps) {
    const [loadedSize, setLoadedSize] = useState<ImageSize | null>(null)
    const measure = (image: HTMLImageElement) => {
        if (!size && image.naturalWidth > 0) setLoadedSize({ width: image.naturalWidth, height: image.naturalHeight })
    }
    const fail = () => onError(src)
    const ref = useImageStatus(measure, fail)

    const shownSize = size ?? loadedSize
    const ratio = shownSize ? shownSize.width / shownSize.height : FALLBACK_RATIO

    return (
        <div
            style={{ "--flyer-ratio": ratio } as CSSProperties}
            className="w-[min(100%,calc(var(--flyer-height)*var(--flyer-ratio)))] [--flyer-height:560px] wide:[--flyer-height:min(640px,76svh)]"
        >
            <FlyerLightbox src={src} alt={alt} size={shownSize}>
                <img
                    ref={ref}
                    src={src}
                    alt={`Flyer for ${alt}`}
                    onLoad={(event) => measure(event.currentTarget)}
                    onError={fail}
                    style={{ aspectRatio: ratio }}
                    className="block h-auto w-full rounded-xl object-contain shadow-[var(--shadow-dramatic)]"
                />
            </FlyerLightbox>
        </div>
    )
}
