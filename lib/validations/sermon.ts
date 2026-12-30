import { z } from "zod"
import { findLeader } from "@/lib/leadership"

const optionalText = (label: string) =>
    z.string().trim().max(255, `${label} is too long`).transform((value) => value || null)

const isRealDate = (value: string) => {
    const date = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

export const sermonSchema = z.object({
    title: z.string().trim().min(1, "Title is required").max(255, "Title is too long"),
    youtube_url: z.string().trim().min(1, "YouTube URL is required").max(2048, "YouTube URL is too long"),
    speaker: z.discriminatedUnion("type", [
        z.object({ type: z.literal("none") }),
        z.object({
            type: z.literal("leader"),
            slug: z.string().refine((slug) => findLeader(slug) !== undefined, "Choose a speaker from the list"),
        }),
        z.object({
            type: z.literal("guest"),
            name: z.string().trim().min(1, "Guest speaker name is required").max(255, "Guest speaker name is too long"),
            role: optionalText("Guest speaker role"),
        }),
    ]),
    scripture: optionalText("Scripture"),
    sermon_date: z.string().trim()
        .refine((value) => value === "" || (/^\d{4}-\d{2}-\d{2}$/.test(value) && isRealDate(value)), "Enter a valid sermon date")
        .transform((value) => value || null),
})

export type SermonInput = z.input<typeof sermonSchema>
export type SermonValues = z.output<typeof sermonSchema>
