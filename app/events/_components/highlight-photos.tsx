"use client"

import { useState, type CSSProperties } from "react"
import { AnimatePresence } from "framer-motion"
import { GalleryLightbox } from "@/app/gallery/_components/gallery-lightbox"

export type HighlightPhoto = { url: string; alt: string; width: number; height: number }

/**
 * Whole photos in rows of equal height, which open in the gallery lightbox.
 * Each photo grows with its width, so a row fills the space without cropping.
 */
export function HighlightPhotos({ photos, label }: { photos: HighlightPhoto[]; label: string }) {
    const [openIndex, setOpenIndex] = useState<number | null>(null)

    return (
        <>
            <ul className="flex flex-wrap gap-3 [--row-height:150px] sm:gap-4 sm:[--row-height:210px] lg:[--row-height:270px]">
                {photos.map((photo, index) => {
                    const ratio = photo.width / photo.height
                    return (
                        <li
                            key={photo.url}
                            style={{ "--ratio": ratio, flexGrow: ratio } as CSSProperties}
                            className="max-w-full basis-[calc(var(--row-height)*var(--ratio))]"
                        >
                            <button
                                type="button"
                                aria-label={`Open photo ${index + 1} of ${photos.length}: ${photo.alt}`}
                                onClick={(event) => {
                                    // Safari does not focus a clicked button; the lightbox returns focus here.
                                    event.currentTarget.focus()
                                    setOpenIndex(index)
                                }}
                                style={{ aspectRatio: ratio }}
                                className="block w-full cursor-zoom-in overflow-hidden rounded-2xl bg-black/5 outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
                            >
                                <img
                                    loading="lazy"
                                    decoding="async"
                                    src={photo.url}
                                    alt={photo.alt}
                                    width={photo.width}
                                    height={photo.height}
                                    className="h-full w-full object-contain"
                                />
                            </button>
                        </li>
                    )
                })}
                {/* Takes the space left in the last row, so its photos do not become huge. */}
                <li aria-hidden className="h-0 grow-[999] basis-0" />
            </ul>

            <AnimatePresence>
                {openIndex !== null && (
                    <GalleryLightbox images={photos} label={label} initialIndex={openIndex} onClose={() => setOpenIndex(null)} />
                )}
            </AnimatePresence>
        </>
    )
}
