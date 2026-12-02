import { z } from "zod"

/** Mirrors the pledges table's check constraints. */
export const pledgeSchema = z.object({
    full_name: z.string().trim().min(1, "Please enter your full name.").max(100, "Name is too long."),
    email: z.string().trim().min(3, "Please enter a valid email address.").max(254, "Email address is too long.").email("Please enter a valid email address."),
    phone: z.string().trim().min(5, "Please enter a valid phone number.").max(30, "Phone number is too long."),
    amount: z.coerce.number().finite("Please enter a valid amount.").gt(0, "Please enter a valid amount.").max(100_000_000, "Please enter a smaller amount."),
    note: z.string().trim().max(1000, "Note is too long.").optional().transform((note) => note || null),
})

export type PledgeInput = z.input<typeof pledgeSchema>
