"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { EventHero } from "@/components/events/event-hero"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { HeroButton, HeroEvent, HeroPhoto } from "@/lib/event-hero"

const DESKTOP_WIDTH = 1280
const PHONE_WIDTH = 390

/** Draws its content at a real screen width and scales it down to fit. Nothing inside can be used. */
function PreviewFrame({ width, maxWidth, children }: { width: number; maxWidth?: number; children: ReactNode }) {
    const frameRef = useRef<HTMLDivElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const [size, setSize] = useState({ scale: 0, height: 0 })

    useEffect(() => {
        const frame = frameRef.current
        const content = contentRef.current
        if (!frame || !content) return

        const measure = () => {
            const scale = Math.min(1, frame.clientWidth / width)
            setSize({ scale, height: content.offsetHeight * scale })
        }
        const observer = new ResizeObserver(measure)
        observer.observe(frame)
        observer.observe(content)
        measure()
        return () => observer.disconnect()
    }, [width])

    return (
        <div
            ref={frameRef}
            style={{ height: size.height, maxWidth }}
            className="relative w-full overflow-hidden rounded-xl bg-[#f5f3ee] ring-1 ring-black/10"
        >
            <div
                ref={contentRef}
                inert
                style={{ width, transform: `scale(${size.scale})` }}
                className="absolute left-0 top-0 origin-top-left pb-6 [--hero-top:0px]"
            >
                {children}
            </div>
        </div>
    )
}

interface HeroPreviewProps {
    event: HeroEvent
    photo: HeroPhoto | null
    button: HeroButton | null
}

/** The public hero with the form's unsaved values. */
export function HeroPreview({ event, photo, button }: HeroPreviewProps) {
    const hero = { event, button, flyerSize: null }

    return (
        <Tabs defaultValue="desktop" className="gap-4">
            <TabsList aria-label="Preview size">
                <TabsTrigger value="desktop" className="px-4">Desktop</TabsTrigger>
                <TabsTrigger value="phone" className="px-4">Phone</TabsTrigger>
            </TabsList>
            <TabsContent value="desktop">
                <PreviewFrame width={DESKTOP_WIDTH}>
                    <EventHero {...hero} photo={null} layout="desktop" />
                </PreviewFrame>
            </TabsContent>
            <TabsContent value="phone">
                <div className="flex flex-wrap items-start gap-6">
                    {photo && (
                        <figure className="w-full max-w-[320px] space-y-2">
                            <figcaption className="text-xs font-medium text-ink-muted">With the hero photo</figcaption>
                            <PreviewFrame width={PHONE_WIDTH}>
                                <EventHero {...hero} photo={photo} layout="phone" />
                            </PreviewFrame>
                        </figure>
                    )}
                    <figure className="w-full max-w-[320px] space-y-2">
                        <figcaption className="text-xs font-medium text-ink-muted">
                            {photo ? "If the photo is removed or cannot load" : "Without a hero photo"}
                        </figcaption>
                        <PreviewFrame width={PHONE_WIDTH}>
                            <EventHero {...hero} photo={null} layout="phone" />
                        </PreviewFrame>
                    </figure>
                </div>
            </TabsContent>
        </Tabs>
    )
}
