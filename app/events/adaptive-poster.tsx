"use client"

import { FlyerLightbox } from "@/components/events/flyer-lightbox"
import type { ImageSize } from "@/lib/image-size"
import { PosterFrame } from "./_components/poster-frame"

interface AdaptivePosterProps {
    src?: string | null
    alt: string
    size: ImageSize | null
    badge?: string | null
    theme: "light" | "dark"
}

/** Shows the whole poster and enlarges it on click. */
export function AdaptivePoster({ src, alt, size, badge, theme }: AdaptivePosterProps) {
    return (
        <PosterFrame
            src={src}
            alt={alt}
            size={size}
            badge={badge}
            theme={theme}
            wrap={(poster) => src ? <FlyerLightbox src={src} alt={alt} size={size}>{poster}</FlyerLightbox> : poster}
        />
    )
}
