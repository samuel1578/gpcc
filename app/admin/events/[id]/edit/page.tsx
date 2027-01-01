import { requireAdminPage } from "@/lib/auth/admin"
import { notFound } from "next/navigation"
import { getEventById } from "@/lib/actions/events"
import { EventForm } from "@/components/admin/event-form"

interface EditEventPageProps {
    params: Promise<{
        id: string
    }>
}

export const metadata = {
    title: "Edit Event | GPCC Admin",
}

export default async function EditEventPage({ params }: EditEventPageProps) {
    const { id } = await params
    await requireAdminPage(`/admin/events/${id}/edit`)
    const event = await getEventById(id)

    if (!event) {
        notFound()
    }

    return <EventForm initialData={event} />
}
