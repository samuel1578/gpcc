"use client"

import { useFormContext, useWatch } from "react-hook-form"
import { HeroPreview } from "@/components/admin/hero-preview"
import { getHeroButton } from "@/lib/event-hero"
import type { EventFormValues } from "@/lib/validations/event"

/** The event page's hero with the form's unsaved values. `galleryHref` is null unless the linked album is public. */
export function EventPreview({ galleryHref }: { galleryHref: string | null }) {
    const { control } = useFormContext<EventFormValues>()
    // Only these, so that typing in Event details does not redraw the preview.
    const [title, theme, venue, start_date, end_date, cover_image] = useWatch({
        control,
        name: ["title", "theme", "venue", "start_date", "end_date", "cover_image"],
    })
    const [hero_photo, hero_focal_x, hero_focal_y, button_label, button_link] = useWatch({
        control,
        name: ["hero_photo", "hero_focal_x", "hero_focal_y", "button_label", "button_link"],
    })
    const [flyer_background, flyer_accent, hero_background, hero_accent] = useWatch({
        control,
        name: ["flyer_background", "flyer_accent", "hero_background", "hero_accent"],
    })

    return (
        <HeroPreview
            event={{
                title,
                theme: theme || null,
                venue: venue || null,
                start_date,
                end_date,
                cover_image: cover_image || null,
                flyer_background: flyer_background ?? null,
                flyer_accent: flyer_accent ?? null,
                hero_background: hero_background?.toLowerCase() ?? null,
                hero_accent: hero_accent?.toLowerCase() ?? null,
            }}
            photo={hero_photo ? { url: hero_photo, sources: [], focalX: hero_focal_x ?? 50, focalY: hero_focal_y ?? 50 } : null}
            button={getHeroButton({ button_label, button_link }, galleryHref)}
        />
    )
}
