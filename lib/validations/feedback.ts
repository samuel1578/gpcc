import { z } from "zod"

export const feedbackSchema = z.object({
    name: z.string().trim().min(1, "Please enter your name").max(100, "Name is too long"),
    email: z.string().trim().min(3, "Please enter a valid email address").max(254, "Email address is too long").email("Please enter a valid email address"),
    // The form's feedback type is its subject line.
    feedback_type: z.string().trim().min(1, "Please select a feedback type").max(200, "Feedback type is too long"),
    message: z.string().trim().min(1, "Please enter a message").max(5000, "Message is too long"),
})
