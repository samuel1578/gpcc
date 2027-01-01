import { requireAdminPage } from "@/lib/auth/admin"
import { EventForm } from "@/components/admin/event-form"

export const metadata = {
    title: "Create Event | GPCC Admin",
}

export default async function CreateEventPage() {
    await requireAdminPage("/admin/events/create")

    return <EventForm />
}
