import { z } from "zod"

export const newsletterSchema = z.object({
    email: z
        .string()
        .trim()
        .min(1, "Email is required")
        .max(254, "Email address is too long")
        .email("Please enter a valid email address"),
})

export type NewsletterFormValues = z.infer<typeof newsletterSchema>
