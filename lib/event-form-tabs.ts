import type { EventFormValues } from "@/lib/validations/event"

export const EVENT_TABS = [
    { value: "basics", label: "Basics" },
    { value: "details", label: "Details" },
    { value: "scripture", label: "Theme and scripture" },
    { value: "look", label: "Look" },
    { value: "photos", label: "Photos" },
] as const

export type EventTab = (typeof EVENT_TABS)[number]["value"]
type FieldName = keyof EventFormValues
/** `group` is the closed section that holds the field. */
type FieldPlace = { tab: EventTab; group?: "more" | "colours" }

/** Where the form shows each field, in reading order. Every field needs a place, so its errors can be found. */
export const FIELD_PLACES: Record<FieldName, FieldPlace> = {
    // In the bar above the tabs.
    status: { tab: "basics" },
    title: { tab: "basics" },
    start_date: { tab: "basics" },
    end_date: { tab: "basics" },
    venue: { tab: "basics" },
    cover_image: { tab: "basics" },
    cover_thumbnail: { tab: "basics" },
    short_description: { tab: "basics" },
    slug: { tab: "basics", group: "more" },
    event_type: { tab: "basics", group: "more" },
    featured: { tab: "basics", group: "more" },
    is_homepage_featured: { tab: "basics", group: "more" },
    details_rich: { tab: "details" },
    schedule: { tab: "details" },
    theme: { tab: "scripture" },
    scripture: { tab: "scripture" },
    scripture_translation: { tab: "scripture" },
    scripture_text: { tab: "scripture" },
    hero_photo: { tab: "look" },
    hero_photo_source: { tab: "look" },
    hero_focal_x: { tab: "look" },
    hero_focal_y: { tab: "look" },
    flyer_background: { tab: "look" },
    flyer_accent: { tab: "look" },
    hero_background: { tab: "look", group: "colours" },
    hero_accent: { tab: "look", group: "colours" },
    button_label: { tab: "look" },
    button_link: { tab: "look" },
    gallery_album_id: { tab: "photos" },
    photo_highlights: { tab: "photos" },
    // An older list of photos, kept as stored but not shown.
    gallery: { tab: "photos" },
}

/** The form fields behind error names such as "schedule.0.day", in reading order. */
export function getFieldsWithErrors(names: string[]): FieldName[] {
    const roots = new Set(names.map((name) => name.split(".")[0]))
    return (Object.keys(FIELD_PLACES) as FieldName[]).filter((name) => roots.has(name))
}
