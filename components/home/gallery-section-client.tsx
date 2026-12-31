"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type MouseEvent, type PointerEvent } from "react"
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { GalleryLightbox } from "@/app/gallery/_components/gallery-lightbox"
import { EditableSection, EditableText } from "@/components/design-mode/editable"
import { PageContainer } from "@/components/layout/page-container"
import { Reveal } from "@/components/motion/reveal"
import { SITE } from "@/lib/site"
import type { HomepagePhoto } from "@/lib/spotlight"
import { cn } from "@/lib/utils"

/** Displayed width divided by height. Only photos outside this range are cropped. */
const MIN_RATIO = 0.5
const MAX_RATIO = 2

/** With fewer photos than this, the desktop layout has one row. */
const MIN_PHOTOS_FOR_TWO_ROWS = 6

/** Space in pixels kept between a focused photo and the edge of the screen. */
const FOCUS_MARGIN = 16

/** A press that moves further than this many pixels is a drag, not a click. */
const DRAG_DISTANCE = 10

/** The mobile row drifts this many pixels a second. */
const DRIFT_SPEED = 24

/** The drift starts again this long after the last touch or swipe, in milliseconds. */
const DRIFT_RESUME_DELAY = 3000

function getRatio({ width, height }: HomepagePhoto): number {
    return Math.min(MAX_RATIO, Math.max(MIN_RATIO, width / height))
}

function getAlt({ label }: HomepagePhoto): string {
    return label.trim() || `Life at ${SITE.name}`
}

/** Number of photos in the top row. Photos in a row share a height, so ratios stand for widths. */
function getTopRowCount(photos: HomepagePhoto[]): number {
    if (photos.length < MIN_PHOTOS_FOR_TWO_ROWS) return photos.length

    const total = photos.reduce((sum, photo) => sum + getRatio(photo), 0)
    let best = 1
    let smallestGap = Infinity
    let top = 0
    for (let count = 1; count < photos.length; count++) {
        top += getRatio(photos[count - 1])
        const gap = Math.abs(total - 2 * top)
        if (gap < smallestGap) {
            smallestGap = gap
            best = count
        }
    }
    return best
}

type PhotoListProps = {
    photos: HomepagePhoto[]
    onOpen: (photo: HomepagePhoto) => void
    onFail: (photo: HomepagePhoto) => void
}

export function GallerySectionClient({ photos: allPhotos }: { photos: HomepagePhoto[] }) {
    const [failedUrls, setFailedUrls] = useState<string[]>([])
    const [openIndex, setOpenIndex] = useState<number | null>(null)

    const photos = allPhotos.filter(({ url }) => !failedUrls.includes(url))
    if (photos.length === 0) return null

    const topRowCount = getTopRowCount(photos)
    const bottomRow = photos.slice(topRowCount)
    const listProps = {
        onOpen: (photo: HomepagePhoto) => setOpenIndex(photos.indexOf(photo)),
        onFail: ({ url }: HomepagePhoto) => setFailedUrls((urls) => [...urls, url]),
    }

    return (
        <EditableSection
            id="home.gallery"
            label="Gallery"
            pageKey="home"
            // Clip, not hidden: a hidden section could be scrolled sideways by keyboard focus.
            className="w-full overflow-x-clip"
        >
            <div className="py-5">
                <PageContainer>
                    <Reveal className="mx-auto max-w-3xl text-center">
                        <div className="w-full rounded-2xl glass-panel px-6 py-5 lg:py-4 text-center shrink-0">
                            <p className="font-display font-semibold text-red-600 text-xl lg:text-lg uppercase lg:normal-case tracking-wide lg:tracking-normal">Our Community</p>
                            <EditableText
                                id="home.gallery.title"
                                label="Gallery Heading"
                                pageKey="home"
                                as="h2"
                                className="mt-1 font-display font-semibold text-ink leading-tight"
                            >
                                A life shared, a faith lived.
                            </EditableText>
                        </div>
                    </Reveal>
                </PageContainer>

                {/* Two rows, 1024px and up */}
                <div className="mt-12 hidden space-y-6 lg:block">
                    <PhotoRow photos={photos.slice(0, topRowCount)} direction="left" {...listProps} />
                    {bottomRow.length > 0 && <PhotoRow photos={bottomRow} direction="right" {...listProps} />}
                </div>

                {/* Gallery wall, below 1024px */}
                <PhotoWall photos={photos} paused={openIndex !== null} {...listProps} />

                <Reveal delay={0.2} className="mt-10 text-center">
                    <Link
                        href="/gallery"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-deep)] max-lg:text-white hover:underline"
                    >
                        View full gallery <ArrowRight className="h-4 w-4" />
                    </Link>
                </Reveal>
            </div>

            <AnimatePresence>
                {openIndex !== null && (
                    <GalleryLightbox
                        images={photos.map((photo) => ({ url: photo.url, alt: getAlt(photo) }))}
                        label="Our Community photos"
                        initialIndex={openIndex}
                        onClose={() => setOpenIndex(null)}
                    />
                )}
            </AnimatePresence>
        </EditableSection>
    )
}

/**
 * One full-width row that moves sideways as the page scrolls, from one end to
 * the other. A row narrower than the screen is centred and stays still. With
 * reduced motion it is a normal horizontal scroller.
 */
function PhotoRow({ photos, direction, onOpen, onFail }: PhotoListProps & { direction: "left" | "right" }) {
    const rowRef = useRef<HTMLDivElement>(null)
    const listRef = useRef<HTMLUListElement>(null)
    const reducedMotion = useReducedMotion()

    // Photos past the edge would otherwise start loading only as they slide in.
    // Never true while the row is hidden, so phones do not load these.
    const isNear = useInView(rowRef, { once: true, margin: "100% 0px" })

    // Moves while the row is on screen: from half of it showing at the bottom
    // of the screen, until its top nears the fixed header.
    const { scrollYProgress } = useScroll({ target: rowRef, offset: ["0.5 end", "0.2 0.1"] })
    const rowWidth = useMotionValue(0)
    const listWidth = useMotionValue(0)
    const focusedPhoto = useMotionValue<HTMLElement | null>(null)

    useEffect(() => {
        const row = rowRef.current
        const list = listRef.current
        if (!row || !list) return

        const observer = new ResizeObserver(() => {
            rowWidth.set(row.clientWidth)
            listWidth.set(list.offsetWidth)
        })
        observer.observe(row)
        observer.observe(list)
        return () => observer.disconnect()
    }, [rowWidth, listWidth])

    const x = useTransform(() => {
        // Read every value first: Framer Motion only follows those read on each run.
        const progress = scrollYProgress.get()
        const visible = rowWidth.get()
        const travel = listWidth.get() - visible
        const focused = focusedPhoto.get()
        if (reducedMotion || travel <= 0) return 0

        const position = -travel * (direction === "left" ? progress : 1 - progress)
        if (!focused) return position

        // Move only as far as needed to show the whole focused photo.
        const start = FOCUS_MARGIN - focused.offsetLeft
        const end = visible - FOCUS_MARGIN - focused.offsetLeft - focused.offsetWidth
        return Math.min(Math.max(position, start), end)
    })

    return (
        <div
            ref={rowRef}
            className="relative [--row-height:clamp(276px,27vw,520px)] motion-reduce:overflow-x-auto motion-reduce:overscroll-x-contain motion-reduce:py-2"
        >
            <motion.ul
                ref={listRef}
                style={{ x }}
                onFocus={(event: FocusEvent<HTMLElement>) => {
                    if (event.target.matches(":focus-visible")) focusedPhoto.set(event.target)
                }}
                onBlur={() => focusedPhoto.set(null)}
                className="relative mx-auto flex w-max gap-6"
            >
                {photos.map((photo, index) => (
                    <li key={photo.url + index} className="shrink-0">
                        <PhotoButton
                            photo={photo}
                            eager={isNear}
                            onOpen={onOpen}
                            onFail={onFail}
                            className="h-[var(--row-height)]"
                            style={{ width: `calc(var(--row-height) * ${getRatio(photo)})` }}
                            sizes={`calc(clamp(276px, 27vw, 520px) * ${getRatio(photo)})`}
                        />
                    </li>
                ))}
            </motion.ul>
        </div>
    )
}

/**
 * One row with native sideways scrolling. Every photo covers a similar area.
 * While on screen it drifts slowly to one end and back, and waits whenever
 * someone touches, swipes or tabs through it. Still with reduced motion.
 */
function PhotoWall({ photos, paused, onOpen, onFail }: PhotoListProps & { paused: boolean }) {
    const scrollerRef = useRef<HTMLDivElement>(null)
    const isTouched = useRef(false)
    const resumeAt = useRef(0)
    const driftDirection = useRef<1 | -1>(1)
    const reducedMotion = useReducedMotion()
    // Never true while the row is hidden, so nothing runs on desktop.
    const isOnScreen = useInView(scrollerRef, { amount: 0.3 })
    const canDrift = isOnScreen && !paused && !reducedMotion

    const isWaiting = () => isTouched.current || performance.now() < resumeAt.current
    const wait = () => {
        resumeAt.current = performance.now() + DRIFT_RESUME_DELAY
    }

    useEffect(() => {
        const scroller = scrollerRef.current
        if (!scroller || !canDrift) return

        // Kept here because browsers may round scrollLeft, which would lose slow movement.
        let position: number | null = null
        let lastTime = performance.now()
        let frame = requestAnimationFrame(function drift(time) {
            frame = requestAnimationFrame(drift)
            // Capped, so returning to the browser tab does not cause a jump.
            const elapsed = Math.min(Math.max(time - lastTime, 0), 50)
            lastTime = time

            const end = scroller.scrollWidth - scroller.clientWidth
            if (end <= 0 || isWaiting() || scroller.querySelector(":focus-visible")) {
                position = null
                return
            }

            position = (position ?? scroller.scrollLeft) + (driftDirection.current * DRIFT_SPEED * elapsed) / 1000
            if (position >= end) driftDirection.current = -1
            else if (position <= 0) driftDirection.current = 1
            position = Math.min(Math.max(position, 0), end)
            scroller.scrollLeft = position
        })
        return () => cancelAnimationFrame(frame)
    }, [canDrift])

    return (
        // The vertical padding keeps shadows and focus rings from being cut off.
        <div
            ref={scrollerRef}
            onTouchStart={() => {
                isTouched.current = true
            }}
            onTouchEnd={(event) => {
                isTouched.current = event.touches.length > 0
                wait()
            }}
            onTouchCancel={() => {
                isTouched.current = false
                wait()
            }}
            onPointerDown={wait}
            onWheel={wait}
            // A swipe keeps gliding after the finger lifts, so wait for that too.
            onScroll={() => {
                if (isWaiting()) wait()
            }}
            className="mt-6 overflow-x-auto overscroll-x-contain py-4 scrollbar-hide lg:hidden"
        >
            <ul className="mx-auto flex w-max items-center gap-3 px-4 [--photo-base:clamp(250px,67vw,420px)]">
                {photos.map((photo, index) => {
                    const ratio = getRatio(photo)
                    return (
                        <li key={photo.url + index} className="shrink-0">
                            <PhotoButton
                                photo={photo}
                                onOpen={onOpen}
                                onFail={onFail}
                                style={{
                                    width: `min(calc(var(--photo-base) * ${Math.sqrt(ratio)}), calc(100vw - 48px))`,
                                    aspectRatio: ratio,
                                }}
                                sizes={`min(calc(clamp(250px, 67vw, 420px) * ${Math.sqrt(ratio)}), calc(100vw - 48px))`}
                            />
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}

function PhotoButton({
    photo,
    eager = false,
    onOpen,
    onFail,
    className,
    style,
    sizes,
}: {
    photo: HomepagePhoto
    eager?: boolean
    onOpen: (photo: HomepagePhoto) => void
    onFail: (photo: HomepagePhoto) => void
    className?: string
    style: CSSProperties
    /** The same width as `style`, which `sizes` needs without CSS variables. */
    sizes: string
}) {
    const imageRef = useRef<HTMLImageElement>(null)
    const pressedAt = useRef<{ x: number; y: number } | null>(null)

    // A photo that failed before React was ready did not report it, so ask again.
    useEffect(() => {
        const image = imageRef.current
        if (image?.complete && image.naturalWidth === 0) image.src = photo.url
    }, [photo.url])

    const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
        pressedAt.current = { x: event.clientX, y: event.clientY }
    }

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
        const start = pressedAt.current
        pressedAt.current = null
        // Keyboard clicks have no detail and no position.
        const isDrag = event.detail > 0 && start !== null
            && Math.hypot(event.clientX - start.x, event.clientY - start.y) > DRAG_DISTANCE
        if (isDrag) return

        // Safari does not focus a clicked button; the lightbox returns focus here.
        event.currentTarget.focus()
        onOpen(photo)
    }

    return (
        <button
            type="button"
            aria-haspopup="dialog"
            onPointerDown={handlePointerDown}
            onClick={handleClick}
            className={cn(
                "relative block cursor-zoom-in scroll-mx-4 scroll-mb-4 scroll-mt-[calc(var(--header-height)+1rem)] overflow-hidden rounded-2xl bg-black/5 shadow-[var(--shadow-soft)] outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2",
                className,
            )}
            style={style}
        >
            {/* Not next/image: it drops srcSet while the site has image optimization turned off. */}
            <img
                ref={imageRef}
                // Before src, or some browsers ignore it.
                loading={eager ? "eager" : "lazy"}
                decoding="async"
                sizes={photo.sources.length > 0 ? sizes : undefined}
                srcSet={photo.sources.map(({ url, width }) => `${url} ${width}w`).join(", ") || undefined}
                src={photo.url}
                alt={getAlt(photo)}
                width={photo.width}
                height={photo.height}
                draggable={false}
                onError={() => onFail(photo)}
                className="absolute inset-0 h-full w-full object-cover"
            />
        </button>
    )
}
