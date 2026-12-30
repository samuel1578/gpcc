"use client"

import { useRef, useState, useTransition } from "react"
import { PlayCircle, Trash2, Plus, AlertCircle, Loader2, Pencil, Save } from "lucide-react"
import { createSermon, deleteSermon, getAdminSermons, setSermonSpotlight, updateSermon } from "@/lib/actions/sermons"
import { runAction } from "@/lib/run-action"
import { PASTORAL_BOARD, findLeader } from "@/lib/leadership"
import { buildThumbnailUrl, extractYouTubeId } from "@/lib/youtube"
import type { SermonInput } from "@/lib/validations/sermon"
import { Reveal } from "@/components/motion/reveal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import { useEffect } from "react"
import type { Sermon } from "@/lib/types/database"

/** Speaker menu value for someone who is not in the leadership list. */
const GUEST = "guest"

const EMPTY_FORM = {
    title: "",
    url: "",
    /** "" for no speaker, a leader's slug, or GUEST. */
    speaker: "",
    guestName: "",
    guestRole: "",
    scripture: "",
    date: "",
}

type SermonForm = typeof EMPTY_FORM

function toForm(sermon: Sermon): SermonForm {
    const slug = sermon.speaker_slug && findLeader(sermon.speaker_slug) ? sermon.speaker_slug : ""
    return {
        title: sermon.title,
        url: sermon.youtube_url,
        speaker: slug || (sermon.speaker_name ? GUEST : ""),
        guestName: sermon.speaker_name ?? "",
        guestRole: sermon.speaker_role ?? "",
        scripture: sermon.scripture ?? "",
        date: sermon.sermon_date ?? "",
    }
}

function toSpeaker(form: SermonForm): SermonInput["speaker"] {
    if (form.speaker === GUEST) return { type: "guest", name: form.guestName, role: form.guestRole }
    return form.speaker ? { type: "leader", slug: form.speaker } : { type: "none" }
}

function speakerName(sermon: Sermon): string | undefined {
    return (sermon.speaker_slug ? findLeader(sermon.speaker_slug)?.name : sermon.speaker_name) ?? undefined
}

export function SermonsAdminClient() {
    const [sermons, setSermons] = useState<Sermon[]>([])
    const [form, setForm] = useState(EMPTY_FORM)
    /** The sermon being edited, or null when adding a new one. */
    const [editing, setEditing] = useState<Sermon | null>(null)
    const titleInput = useRef<HTMLInputElement>(null)
    const [isPending, startTransition] = useTransition()
    const [spotlightPendingId, setSpotlightPendingId] = useState<string | null>(null)

    useEffect(() => {
        const fetchSermons = async () => {
            const data = await getAdminSermons()
            setSermons(data)
        }
        fetchSermons()
    }, [])

    const videoId = extractYouTubeId(form.url)
    // An unchanged link is left alone, so an older sermon can always be edited.
    const canSubmit = videoId !== null || (editing !== null && form.url === editing.youtube_url)

    const setField = (field: keyof SermonForm, value: string) => {
        setForm((current) => ({ ...current, [field]: value }))
    }

    const startEditing = (sermon: Sermon) => {
        setEditing(sermon)
        setForm(toForm(sermon))
        titleInput.current?.focus()
    }

    const resetForm = () => {
        setEditing(null)
        setForm(EMPTY_FORM)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!canSubmit) return

        const values: SermonInput = {
            title: form.title,
            youtube_url: form.url,
            speaker: toSpeaker(form),
            scripture: form.scripture,
            sermon_date: form.date,
        }

        startTransition(async () => {
            const result = await runAction(() => editing ? updateSermon(editing.id, values) : createSermon(values))
            if (!result.ok) {
                toast.error(result.error)
                return
            }

            toast.success(editing ? "Sermon updated" : "Sermon added successfully")
            resetForm()
            try {
                setSermons(await getAdminSermons())
            } catch {
                toast.error("Saved, but the list could not be refreshed. Reload the page.")
            }
        })
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this sermon?")) return

        try {
            await deleteSermon(id)
            toast.success("Sermon deleted")
            if (editing?.id === id) resetForm()
            const updated = await getAdminSermons()
            setSermons(updated)
        } catch (err: any) {
            toast.error("Failed to delete sermon")
        }
    }

    const spotlightCount = sermons.filter((s) => s.is_spotlight).length
    const atMaxSpotlight = spotlightCount >= 6

    const handleToggleSpotlight = async (sermon: Sermon) => {
        if (spotlightPendingId !== null) return

        const nextEnabled = !sermon.is_spotlight
        setSpotlightPendingId(sermon.id)

        try {
            await setSermonSpotlight(sermon.id, nextEnabled)
            toast.success(
                nextEnabled
                    ? `"${sermon.title}" added to Featured Sermons`
                    : `"${sermon.title}" removed from Featured Sermons`
            )
            const updated = await getAdminSermons()
            setSermons(updated)
        } catch (err: any) {
            console.error("Toggle spotlight error:", err)
            toast.error("Failed to update Featured Sermons", {
                description: err.message || "Please try again."
            })
        } finally {
            setSpotlightPendingId(null)
        }
    }

    return (
        <div className="space-y-10">
            <Reveal>
                <div>
                    <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
                        Sermons Management
                    </h1>
                    <p className="text-ink-muted">
                        Add, edit and manage YouTube-hosted sermons for the media center.
                    </p>
                </div>
            </Reveal>

            <div className="grid gap-8 lg:grid-cols-12 items-start">
                {/* Form Section */}
                <div className="lg:col-span-5">
                    <Reveal delay={0.1}>
                        <Card className="glass-panel border-none shadow-[var(--shadow-soft)]">
                            <CardHeader>
                                <CardTitle className="font-display text-xl">{editing ? "Edit Sermon" : "Add New Sermon"}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <label htmlFor="sermon-title" className="text-xs font-bold uppercase tracking-wider text-ink-muted">Sermon Title</label>
                                        <Input
                                            id="sermon-title"
                                            ref={titleInput}
                                            value={form.title}
                                            onChange={(e) => setField("title", e.target.value)}
                                            placeholder="e.g. The Power of Faith"
                                            className="bg-white/50"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="sermon-url" className="text-xs font-bold uppercase tracking-wider text-ink-muted">YouTube URL</label>
                                        <Input
                                            id="sermon-url"
                                            value={form.url}
                                            onChange={(e) => setField("url", e.target.value)}
                                            placeholder="https://www.youtube.com/watch?v=..."
                                            className="bg-white/50"
                                            required
                                        />
                                        {!canSubmit && form.url && (
                                            <p className="text-[10px] text-amber-600 flex items-center gap-1">
                                                <AlertCircle className="h-3 w-3" /> Enter a valid YouTube URL
                                            </p>
                                        )}
                                    </div>

                                    {videoId && (
                                        <div className="space-y-2">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Preview</p>
                                            <div className="relative aspect-video rounded-xl overflow-hidden border border-black/5 shadow-sm">
                                                <img
                                                    src={buildThumbnailUrl(videoId)}
                                                    alt="Preview"
                                                    className="w-full h-full object-cover"
                                                />
                                                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                                    <PlayCircle className="h-10 w-10 text-white opacity-80" />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-2">
                                        <label htmlFor="sermon-speaker" className="text-xs font-bold uppercase tracking-wider text-ink-muted">Speaker (optional)</label>
                                        <select
                                            id="sermon-speaker"
                                            value={form.speaker}
                                            onChange={(e) => setField("speaker", e.target.value)}
                                            className="h-9 w-full rounded-md border border-input bg-white/50 px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-red-600/40"
                                        >
                                            <option value="">No speaker</option>
                                            {PASTORAL_BOARD.map((leader) => (
                                                <option key={leader.slug} value={leader.slug}>{leader.name}</option>
                                            ))}
                                            <option value={GUEST}>Guest speaker</option>
                                        </select>
                                    </div>

                                    {form.speaker === GUEST && (
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="space-y-2">
                                                <label htmlFor="sermon-guest-name" className="text-xs font-bold uppercase tracking-wider text-ink-muted">Guest Name</label>
                                                <Input
                                                    id="sermon-guest-name"
                                                    value={form.guestName}
                                                    onChange={(e) => setField("guestName", e.target.value)}
                                                    className="bg-white/50"
                                                    required
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label htmlFor="sermon-guest-role" className="text-xs font-bold uppercase tracking-wider text-ink-muted">Guest Role (optional)</label>
                                                <Input
                                                    id="sermon-guest-role"
                                                    value={form.guestRole}
                                                    onChange={(e) => setField("guestRole", e.target.value)}
                                                    className="bg-white/50"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-2">
                                            <label htmlFor="sermon-scripture" className="text-xs font-bold uppercase tracking-wider text-ink-muted">Scripture (optional)</label>
                                            <Input
                                                id="sermon-scripture"
                                                value={form.scripture}
                                                onChange={(e) => setField("scripture", e.target.value)}
                                                placeholder="e.g. Matthew 7:13-14"
                                                className="bg-white/50"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label htmlFor="sermon-date" className="text-xs font-bold uppercase tracking-wider text-ink-muted">Date Preached (optional)</label>
                                            <Input
                                                id="sermon-date"
                                                type="date"
                                                value={form.date}
                                                onChange={(e) => setField("date", e.target.value)}
                                                className="bg-white/50"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex gap-3">
                                        <Button
                                            type="submit"
                                            disabled={isPending || !canSubmit}
                                            className="flex-1 bg-red-600 hover:bg-red-700 text-white gap-2"
                                        >
                                            {editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                                            {isPending ? "Saving..." : editing ? "Save Changes" : "Add Sermon"}
                                        </Button>
                                        {editing && (
                                            <Button type="button" variant="outline" onClick={resetForm} disabled={isPending}>
                                                Cancel
                                            </Button>
                                        )}
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </Reveal>
                </div>

                {/* List Section */}
                <div className="lg:col-span-7">
                    <Reveal delay={0.2}>
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h3 className="font-display text-xl font-bold text-ink">Existing Sermons</h3>
                                <span className={`text-xs font-bold uppercase tracking-wider ${atMaxSpotlight ? "text-red-600" : "text-ink-muted"}`}>
                                    Featured Sermons: {spotlightCount} / 6
                                </span>
                            </div>
                            {atMaxSpotlight && (
                                <p className="text-[11px] text-amber-600 flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3 shrink-0" /> Maximum of 6 Featured Sermons reached. Turn one off to select another.
                                </p>
                            )}
                            {sermons.length === 0 ? (
                                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black/5 p-12 text-center bg-white/30">
                                    <PlayCircle className="h-10 w-10 text-ink-muted/30 mb-4" />
                                    <p className="text-ink-muted">No sermons added yet.</p>
                                </div>
                            ) : (
                                <div className="grid gap-4">
                                    {sermons.map((sermon) => (
                                        <div
                                            key={sermon.id}
                                            className="flex items-center gap-4 p-3 rounded-2xl glass-panel border-none shadow-sm hover:shadow-md transition-all group"
                                        >
                                            <div className="relative h-16 w-28 shrink-0 rounded-lg overflow-hidden border border-black/5">
                                                <img
                                                    src={sermon.thumbnail_url}
                                                    alt={sermon.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-bold text-ink truncate">{sermon.title}</h4>
                                                {speakerName(sermon) && (
                                                    <p className="text-xs text-ink-muted truncate">{speakerName(sermon)}</p>
                                                )}
                                                <p className="text-[10px] text-ink-muted truncate">{sermon.youtube_url}</p>
                                            </div>
                                            <div className="flex shrink-0 flex-col items-center gap-1.5" title="Homepage spotlight">
                                                <Switch
                                                    checked={sermon.is_spotlight}
                                                    disabled={spotlightPendingId !== null || (!sermon.is_spotlight && atMaxSpotlight)}
                                                    onCheckedChange={() => handleToggleSpotlight(sermon)}
                                                    aria-label={`${sermon.is_spotlight ? "Remove" : "Add"} ${sermon.title} ${sermon.is_spotlight ? "from" : "to"} Featured Sermons`}
                                                />
                                                {spotlightPendingId === sermon.id ? (
                                                    <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-ink-muted">
                                                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                                        Saving
                                                    </span>
                                                ) : (
                                                    <span className={`text-[9px] font-bold uppercase tracking-wider ${sermon.is_spotlight ? "text-red-600" : "text-ink-muted"}`}>
                                                        {sermon.is_spotlight ? "Spotlight ON" : "Spotlight"}
                                                    </span>
                                                )}
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => startEditing(sermon)}
                                                disabled={isPending}
                                                aria-label={`Edit ${sermon.title}`}
                                                className="text-ink-muted hover:text-ink transition-colors"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Delete ${sermon.title}`}
                                                onClick={() => handleDelete(sermon.id)}
                                                className="text-ink-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </Reveal>
                </div>
            </div>
        </div>
    )
}
