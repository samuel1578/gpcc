"use client"

import { useRef, useState, type CSSProperties } from "react"
import { useInView } from "framer-motion"
import { Pause, Play } from "lucide-react"
import { GAP_UNITS, MIN_DRIFTING, getColumnUnits, getFlyerRatio, getSetCount, toColumns, type WallFlyer } from "@/lib/event-wall"
import { cn } from "@/lib/utils"

/** Seconds a column takes to move by its own width. */
const SECONDS_PER_UNIT = 24

/**
 * Event flyers beside the /events heading. Decorative: the list below links to
 * every event. Six or more drift; fewer stand still, whole and without repeats.
 */
export function FlyerWall({ flyers: allFlyers }: { flyers: WallFlyer[] }) {
    const [failedUrls, setFailedUrls] = useState<string[]>([])
    const [isPaused, setIsPaused] = useState(false)
    const wallRef = useRef<HTMLDivElement>(null)
    const isOnScreen = useInView(wallRef)

    const flyers = allFlyers.filter(({ url }) => !failedUrls.includes(url))
    if (flyers.length === 0) return null

    const isDrifting = flyers.length >= MIN_DRIFTING
    const columns = toColumns(flyers)
    const onFail = (url: string) => setFailedUrls((urls) => urls.includes(url) ? urls : [...urls, url])

    return (
        // Below 1024px it has its own space under the text; from there it fills the right of the hero.
        <div ref={wallRef} className="group/wall relative h-[320px] overflow-hidden lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[54%] lg:overflow-visible">
            <div aria-hidden className="absolute inset-0">
                {isDrifting ? (
                    <div className="absolute -inset-y-[max(30%,9vw)] left-[4%] flex w-[104%] rotate-[9deg] gap-[3%] lg:left-[12%] lg:w-[112%]">
                        {columns.map((column, index) => (
                            <DriftingColumn
                                key={index}
                                flyers={column}
                                isReversed={index === 1}
                                isRunning={isOnScreen && !isPaused}
                                onFail={onFail}
                            />
                        ))}
                    </div>
                ) : (
                    <StillFlyers columns={columns} onFail={onFail} />
                )}
            </div>

            {isDrifting && (
                <button
                    type="button"
                    onClick={() => setIsPaused(!isPaused)}
                    className="absolute bottom-4 right-4 z-10 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-ink shadow-lg outline-none hover:bg-white/90 focus-visible:ring-4 focus-visible:ring-red-600 motion-reduce:hidden lg:bottom-6 lg:right-6"
                >
                    {isPaused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
                    {isPaused ? "Play flyers" : "Pause flyers"}
                </button>
            )}
        </div>
    )
}

interface DriftingColumnProps {
    flyers: WallFlyer[]
    isReversed: boolean
    isRunning: boolean
    onFail: (url: string) => void
}

function DriftingColumn({ flyers, isReversed, isRunning, onFail }: DriftingColumnProps) {
    const sets = getSetCount(flyers)
    const style = {
        "--flyer-sets": sets,
        animationName: "flyer-drift",
        animationDuration: `${Math.round(getColumnUnits(flyers) * SECONDS_PER_UNIT)}s`,
        animationTimingFunction: "linear",
        animationIterationCount: "infinite",
        animationDirection: isReversed ? "reverse" : "normal",
        animationPlayState: isRunning ? "running" : "paused",
    } as CSSProperties

    return (
        <div className="min-w-0 flex-1">
            <div style={style} className="group-hover/wall:![animation-play-state:paused] motion-reduce:!animate-none">
                {Array.from({ length: sets }, (_, set) => flyers.map((flyer) => (
                    <FlyerImage key={`${set}-${flyer.id}`} flyer={flyer} onFail={onFail} />
                )))}
            </div>
        </div>
    )
}

/** One flyer, or up to five in two columns, as large as the space allows. */
function StillFlyers({ columns, onFail }: { columns: WallFlyer[][]; onFail: (url: string) => void }) {
    const units = Math.max(...columns.map(getColumnUnits))
    const isSingle = columns.length === 1

    return (
        <div
            style={{ "--units": units } as CSSProperties}
            className={cn(
                "flex h-full items-center justify-center gap-[4%] rotate-[5deg]",
                "[--wall-height:250px] lg:[--wall-height:min(560px,64svh)]",
                isSingle ? "[--widest:78vw] lg:[--widest:42vw]" : "[--widest:42vw] lg:[--widest:22vw]",
            )}
        >
            {columns.map((column, index) => (
                <div key={index} className="w-[min(var(--widest),calc(var(--wall-height)/var(--units)))] shrink-0">
                    {column.map((flyer) => <FlyerImage key={flyer.id} flyer={flyer} onFail={onFail} />)}
                </div>
            ))}
        </div>
    )
}

function FlyerImage({ flyer, onFail }: { flyer: WallFlyer; onFail: (url: string) => void }) {
    return (
        // The space is padding, so every set in a column has exactly the same height.
        <div style={{ paddingBottom: `${GAP_UNITS * 100}%` }}>
            <img
                // It may have failed before React was ready to hear about it.
                ref={(image) => {
                    if (image?.complete && image.naturalWidth === 0) onFail(flyer.url)
                }}
                src={flyer.url}
                alt=""
                decoding="async"
                fetchPriority="low"
                draggable={false}
                onError={() => onFail(flyer.url)}
                style={{ aspectRatio: getFlyerRatio(flyer) }}
                className="block w-full rounded-xl object-contain shadow-[0_12px_32px_rgba(0,0,0,0.35)]"
            />
        </div>
    )
}
