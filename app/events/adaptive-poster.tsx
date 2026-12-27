"use client"

import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Maximize2, X } from "lucide-react"
import {
    Dialog,
    DialogDescription,
    DialogOverlay,
    DialogPortal,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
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
    // As large as the screen allows, leaving room above for the close button.
    const enlargedWidth = size
        ? `min(calc(100vw - 2rem), calc((100dvh - 7rem) * ${size.width / size.height}))`
        : undefined

    return (
        <Dialog>
            <PosterFrame
                src={src}
                alt={alt}
                size={size}
                badge={badge}
                theme={theme}
                wrap={(poster) => (
                    <DialogTrigger
                        aria-label={`Enlarge poster: ${alt}`}
                        className="group relative block w-full cursor-zoom-in rounded-xl"
                    >
                        {poster}
                        <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/0 transition-colors duration-300 group-hover:bg-black/10">
                            <span className="scale-90 rounded-full bg-white/90 p-3 opacity-0 shadow-xl transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
                                <Maximize2 className="h-5 w-5 text-red-600" />
                            </span>
                        </span>
                    </DialogTrigger>
                )}
            />
            {src && (
                <DialogPortal>
                    {/* Above the site header (z-80), which would otherwise cover the poster. */}
                    <DialogOverlay className="z-[90] bg-black/80" />
                    <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[90] -translate-x-1/2 -translate-y-1/2 outline-none">
                        <DialogTitle className="sr-only">{alt}</DialogTitle>
                        <DialogDescription className="sr-only">Full view of event poster</DialogDescription>
                        <img
                            src={src}
                            alt={alt}
                            style={{ width: enlargedWidth }}
                            className="block h-auto max-h-[calc(100dvh-7rem)] max-w-[calc(100vw-2rem)] rounded-xl object-contain"
                        />
                        <DialogPrimitive.Close
                            aria-label="Close poster"
                            className="absolute -top-12 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-xl"
                        >
                            <X className="h-5 w-5" />
                        </DialogPrimitive.Close>
                    </DialogPrimitive.Content>
                </DialogPortal>
            )}
        </Dialog>
    )
}
