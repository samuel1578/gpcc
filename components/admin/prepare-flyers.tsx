"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, Check, Loader2, Palette } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useLeaveWarning } from "@/hooks/use-leave-warning"
import { savePreparedFlyer } from "@/lib/actions/events"
import { fetchFlyer, prepareFlyer, type FlyerNeeds } from "@/lib/flyer"
import { runAction } from "@/lib/run-action"
import type { Event } from "@/lib/types/database"

type Progress = { id: string; title: string; state: "waiting" | "working" | "done" | "failed"; message?: string }

/** A flyer may have no clear accent, so only its background tells whether it was read. */
function getNeeds(event: Event): FlyerNeeds {
    return { colours: !event.flyer_background, copy: !event.cover_thumbnail }
}

/** Returns a message if anything is still missing. */
async function prepareEvent(event: Event, coverImage: string): Promise<string | undefined> {
    let flyer: Blob
    try {
        flyer = await fetchFlyer(coverImage)
    } catch {
        return "The flyer could not be loaded."
    }

    const { colours, cover_thumbnail, problems } = await prepareFlyer(flyer, coverImage, getNeeds(event))
    if (colours || cover_thumbnail) {
        const result = await runAction(() => savePreparedFlyer(event.id, coverImage, { ...colours, cover_thumbnail }))
        if (!result.ok) problems.push(result.error)
        else if (result.warning) problems.push(result.warning)
    }
    return problems.length > 0 ? problems.join(" ") : undefined
}

/** Fills in missing colours and small copies for existing flyers, one event at a time. */
export function PrepareFlyers({ events }: { events: Event[] }) {
    const router = useRouter()
    const [progress, setProgress] = useState<Progress[]>([])
    const [isRunning, setIsRunning] = useState(false)
    useLeaveWarning(isRunning ? "Flyers are still being prepared. Leave anyway?" : null)

    async function run() {
        const waiting = events.filter((event) => {
            const needs = getNeeds(event)
            return event.cover_image && (needs.colours || needs.copy)
        })
        if (waiting.length === 0) {
            setProgress([])
            toast.success("All flyers are ready")
            return
        }

        setIsRunning(true)
        setProgress(waiting.map(({ id, title }) => ({ id, title, state: "waiting" })))
        const update = (id: string, change: Partial<Progress>) =>
            setProgress((current) => current.map((item) => item.id === id ? { ...item, ...change } : item))

        let failed = 0
        for (const event of waiting) {
            update(event.id, { state: "working" })
            const message = await prepareEvent(event, event.cover_image!)
            if (message) failed++
            update(event.id, { state: message ? "failed" : "done", message })
        }

        setIsRunning(false)
        router.refresh()
        if (failed === 0) toast.success("All flyers are ready")
        else toast.warning(`${failed} of ${waiting.length} flyers need attention`, { description: "See the list. You can run this again." })
    }

    const finished = progress.filter(({ state }) => state === "done" || state === "failed").length

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" disabled={isRunning} onClick={run} className="gap-2 bg-white/50">
                    {isRunning ? <Loader2 className="animate-spin" /> : <Palette />} Prepare flyers
                </Button>
                <p className="flex-1 text-xs text-ink-muted">
                    Reads colours and makes small copies for flyers that do not have them. Colours you chose are never changed.
                </p>
            </div>
            {progress.length > 0 && (
                <div className="rounded-2xl glass-panel bg-white/50 p-4">
                    <p role="status" className="text-sm font-medium text-ink">{finished} of {progress.length} flyers checked</p>
                    <ul className="mt-3 space-y-2 text-sm">
                        {progress.map(({ id, title, state, message }) => (
                            <li key={id} className="flex items-start gap-2">
                                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden>
                                    {state === "working" && <Loader2 className="h-4 w-4 animate-spin text-ink-muted" />}
                                    {state === "done" && <Check className="h-4 w-4 text-emerald-600" />}
                                    {state === "failed" && <AlertCircle className="h-4 w-4 text-red-600" />}
                                </span>
                                <span className="min-w-0 text-ink">
                                    {title}
                                    <span className="sr-only">: {state}</span>
                                    {message && <span className="block text-xs text-red-600">{message}</span>}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    )
}
