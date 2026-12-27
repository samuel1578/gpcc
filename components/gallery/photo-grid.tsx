"use client"

import { useState } from "react"
import Image from "next/image"
import { AnimatePresence } from "framer-motion"
import { GalleryLightbox, type LightboxImage } from "@/app/gallery/_components/gallery-lightbox"

/** Photo thumbnails that open in the gallery lightbox. */
export function PhotoGrid({ photos, label }: { photos: (LightboxImage & { alt: string })[]; label: string }) {
    const [openIndex, setOpenIndex] = useState<number | null>(null)

    return (
        <>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                {photos.map((photo, index) => (
                    <li key={photo.url + index}>
                        <button
                            type="button"
                            aria-label={`Open photo ${index + 1} of ${photos.length}: ${photo.alt}`}
                            onClick={(event) => {
                                // Safari does not focus a clicked button; the lightbox returns focus here.
                                event.currentTarget.focus()
                                setOpenIndex(index)
                            }}
                            className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-2xl bg-black/5 outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
                        >
                            <Image
                                src={photo.url}
                                alt={photo.alt}
                                fill
                                loading="lazy"
                                sizes="(max-width: 768px) 50vw, 25vw"
                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                        </button>
                    </li>
                ))}
            </ul>

            <AnimatePresence>
                {openIndex !== null && (
                    <GalleryLightbox images={photos} label={label} initialIndex={openIndex} onClose={() => setOpenIndex(null)} />
                )}
            </AnimatePresence>
        </>
    )
}
