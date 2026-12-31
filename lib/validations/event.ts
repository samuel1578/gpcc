import { z } from "zod"
import { albumIdSchema, highlightsSchema, isHttpsUrl } from "@/lib/event-photos"
import { isHexColour } from "@/lib/event-colours"
import { richDocumentSchema } from "@/lib/rich-text"
import { isSafeLink, isSitePath } from "@/lib/safe-link"

/** Optional text without a default: omitted means unchanged, empty means none. */
function optionalText(max: number, tooLong: string) {
    return z.string().trim().max(max, tooLong).nullable().optional().transform((value) => value === "" ? null : value)
}

const imageUrlSchema = optionalText(2000, "The image address is too long")
    .refine((value) => !value || isHttpsUrl(value), "The image needs an https address")

const colourSchema = z.string().trim().toLowerCase().nullable().optional()
    .transform((value) => value === "" ? null : value)
    .refine((value) => !value || isHexColour(value), "Use a colour such as #1a2b3c")

const focalSchema = z.number({ invalid_type_error: "The focal point must be a number" })
    .int("The focal point must be a whole number")
    .min(0, "The focal point must be between 0 and 100")
    .max(100, "The focal point must be between 0 and 100")
    .optional()

const eventFields = z.object({
    title: z.string().min(1, "Title is required").max(255),
    slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
    event_type: z.enum(["week_event", "season_event"]),
    status: z.enum(["draft", "published"]),
    theme: z.string().max(255).optional().nullable().or(z.literal("")),
    scripture: z.string().max(255).optional().nullable().or(z.literal("")),
    short_description: z.string().min(1, "Short description is required"),
    full_description: z.string().optional().nullable().or(z.literal("")),
    venue: z.string().max(255).optional().nullable().or(z.literal("")),
    start_date: z.string().min(1, "Start date is required"),
    end_date: z.string().min(1, "End date is required"),
    featured: z.boolean().default(false),
    is_homepage_featured: z.boolean().default(false),
    schedule: z.array(
        z.object({
            day: z.string().min(1, "Day/Date label is required"),
            title: z.string().min(1, "Schedule item title is required"),
            time: z.string().min(1, "Time is required"),
        })
    ).default([]),
    gallery: z.array(z.string()).default([]),
    cover_image: z.string().optional().nullable(),
    // No defaults: omitted means unchanged, so an outdated form cannot clear them.
    gallery_album_id: albumIdSchema.nullable().optional(),
    // The column is never null, so null clears it like [].
    photo_highlights: highlightsSchema.nullable().optional().transform((value) => value === null ? [] : value),
    // Same rule for everything below: omitted means unchanged.
    hero_photo: imageUrlSchema,
    hero_photo_source: z.enum(["upload", "gallery"]).nullable().optional(),
    hero_focal_x: focalSchema,
    hero_focal_y: focalSchema,
    flyer_background: colourSchema,
    flyer_accent: colourSchema,
    hero_background: colourSchema,
    hero_accent: colourSchema,
    cover_thumbnail: imageUrlSchema,
    scripture_text: optionalText(1000, "The verse can have at most 1000 characters"),
    scripture_translation: optionalText(40, "The translation can have at most 40 characters"),
    button_label: optionalText(40, "The button label can have at most 40 characters"),
    button_link: optionalText(2000, "The button link can have at most 2000 characters")
        .refine(
            (value) => !value || isSafeLink(value) || isSitePath(value),
            "Use a full web address (https://…), mailto:, tel:, or a page on this site such as /give",
        ),
    details_rich: richDocumentSchema.nullable().optional(),
})

/** For single-field updates such as publish and feature toggles. */
export const eventPatchSchema = eventFields.pick({ status: true, featured: true, is_homepage_featured: true }).partial().strict()

/** What "Prepare flyers" may fill in. */
export const preparedFlyerSchema = eventFields.pick({ flyer_background: true, flyer_accent: true, cover_thumbnail: true }).strict()

export const eventSchema = eventFields.refine((data) => {
    const start = new Date(data.start_date)
    const end = new Date(data.end_date)
    return end >= start
}, {
    message: "End date must be on or after start date",
    path: ["end_date"],
}).superRefine((data, context) => {
    // Each pair must be both set or both empty, so half a pair cannot be sent either.
    if (!data.button_label !== !data.button_link || (data.button_label === undefined) !== (data.button_link === undefined)) {
        context.addIssue(data.button_label
            ? { code: "custom", path: ["button_link"], message: "Add a link for the button, or clear its label" }
            : { code: "custom", path: ["button_label"], message: "Add a label for the button, or clear its link" })
    }
    if (!data.hero_photo !== !data.hero_photo_source || (data.hero_photo === undefined) !== (data.hero_photo_source === undefined)) {
        context.addIssue({ code: "custom", path: ["hero_photo"], message: "The hero photo is incomplete. Choose it again or remove it" })
    }
})

export type EventFormValues = z.infer<typeof eventSchema>
