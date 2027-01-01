"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { AlertCircle, Check, ChevronLeft, Circle, Eye, Loader2, Pencil } from "lucide-react"
import { toast } from "sonner"

import { eventSchema, type EventFormValues } from "@/lib/validations/event"
import { createEvent, updateEvent } from "@/lib/actions/events"
import { EVENT_TABS, FIELD_PLACES, getFieldsWithErrors, type EventTab } from "@/lib/event-form-tabs"
import { plainTextToBlocks, readRichDocument } from "@/lib/rich-text"
import { prepareFlyer } from "@/lib/flyer"
import { runAction } from "@/lib/run-action"
import { useAboveKeyboard } from "@/hooks/use-above-keyboard"
import { useLeaveWarning } from "@/hooks/use-leave-warning"
import { useLinkedAlbum } from "@/hooks/use-linked-album"
import { cn } from "@/lib/utils"
import type { Event } from "@/lib/types/database"

import { Button } from "@/components/ui/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Disclosure, GROUP, INPUT, LABEL, SwitchField, TextField } from "@/components/admin/event-form-fields"
import { EventHeroField } from "@/components/admin/event-hero-field"
import { EventPhotosField } from "@/components/admin/event-photos-field"
import { EventPreview } from "@/components/admin/event-preview"
import { EventScheduleField } from "@/components/admin/event-schedule-field"
import { ImageUpload } from "@/components/admin/image-upload"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

/** Loaded only here, and only in the browser: no public page may import the editor. */
const RichTextEditor = dynamic(() => import("@/components/admin/rich-text-editor"), {
    ssr: false,
    loading: () => <div className="min-h-[250px] animate-pulse rounded-md border border-input bg-white" />,
})

const UNSAVED_CHANGES = "This event has unsaved changes. Leave without saving them?"

interface EventFormProps {
    initialData?: Event | null
}

function slugify(text: string) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim()
}

export function EventForm({ initialData }: EventFormProps) {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [saveError, setSaveError] = useState<string | null>(null)

    const form = useForm<EventFormValues>({
        resolver: zodResolver(eventSchema),
        // The field may be in a closed tab: `showErrors` opens it first.
        shouldFocusError: false,
        defaultValues: initialData
            ? {
                title: initialData.title || "",
                slug: initialData.slug || "",
                event_type: (initialData.event_type as "week_event" | "season_event") || "week_event",
                status: (initialData.status as "draft" | "published") || "draft",
                theme: initialData.theme || "",
                scripture: initialData.scripture || "",
                short_description: initialData.short_description || "",
                scripture_text: initialData.scripture_text ?? "",
                scripture_translation: initialData.scripture_translation ?? "",
                // Undefined until edited, which leaves both stored versions exactly as they are.
                details_rich: undefined,
                venue: initialData.venue || "",
                start_date: initialData.start_date ? initialData.start_date.substring(0, 10) : "",
                end_date: initialData.end_date ? initialData.end_date.substring(0, 10) : "",
                featured: initialData.featured || false,
                is_homepage_featured: initialData.is_homepage_featured || false,
                schedule: Array.isArray(initialData.schedule) ? initialData.schedule : [],
                gallery: Array.isArray(initialData.gallery) ? initialData.gallery : [],
                cover_image: initialData.cover_image || null,
                gallery_album_id: initialData.gallery_album_id,
                photo_highlights: initialData.photo_highlights,
                hero_photo: initialData.hero_photo,
                hero_photo_source: initialData.hero_photo_source,
                hero_focal_x: initialData.hero_focal_x,
                hero_focal_y: initialData.hero_focal_y,
                flyer_background: initialData.flyer_background,
                flyer_accent: initialData.flyer_accent,
                hero_background: initialData.hero_background,
                hero_accent: initialData.hero_accent,
                cover_thumbnail: initialData.cover_thumbnail,
                button_label: initialData.button_label ?? "",
                button_link: initialData.button_link ?? "",
            }
            : {
                title: "",
                slug: "",
                event_type: "week_event",
                status: "draft",
                theme: "",
                scripture: "",
                short_description: "",
                scripture_text: "",
                scripture_translation: "",
                details_rich: undefined,
                venue: "",
                start_date: "",
                end_date: "",
                featured: false,
                is_homepage_featured: false,
                schedule: [],
                gallery: [],
                cover_image: null,
                gallery_album_id: null,
                photo_highlights: [],
                hero_photo: null,
                hero_photo_source: null,
                hero_focal_x: 50,
                hero_focal_y: 50,
                flyer_background: null,
                flyer_accent: null,
                hero_background: null,
                hero_accent: null,
                cover_thumbnail: null,
                button_label: "",
                button_link: "",
            },
    })

    const [initialDetails] = useState(() => {
        const formatted = readRichDocument(initialData?.details_rich)
        return {
            blocks: formatted ?? plainTextToBlocks(initialData?.full_description),
            isDamaged: Boolean(initialData?.details_rich) && !formatted,
        }
    })

    // Auto-generate slug from title
    const titleValue = form.watch("title")
    useEffect(() => {
        if (!initialData && titleValue) {
            form.setValue("slug", slugify(titleValue), { shouldValidate: true })
        }
    }, [titleValue, form, initialData])

    const [isPreparingFlyer, setIsPreparingFlyer] = useState(false)
    const [isHeroBusy, setIsHeroBusy] = useState(false)
    const [isSaved, setIsSaved] = useState(false)
    const latestFlyer = useRef<string | null>(null)
    const [isFlyerUploading, setIsFlyerUploading] = useState(false)
    const isBusy = isLoading || isPreparingFlyer || isFlyerUploading || isHeroBusy
    const hasUnsavedChanges = form.formState.isDirty && !isSaved
    useLeaveWarning(hasUnsavedChanges ? UNSAVED_CHANGES : null)

    const [activeTab, setActiveTab] = useState<EventTab>("basics")
    const [openGroups, setOpenGroups] = useState({ more: false, colours: false })
    const [isPreviewing, setIsPreviewing] = useState(false)
    const [hasFailed, setHasFailed] = useState(false)
    /** A new object each time, so the same field can be asked for twice. */
    const [attention, setAttention] = useState<{ field: keyof EventFormValues } | null>(null)
    const formRef = useRef<HTMLFormElement>(null)
    const tabListRef = useRef<HTMLDivElement>(null)
    const bottomBarRef = useRef<HTMLDivElement>(null)
    const formScroll = useRef(0)
    useAboveKeyboard(bottomBarRef)

    const { album, retry: retryAlbum } = useLinkedAlbum(form.watch("gallery_album_id") ?? null)
    const galleryHref = album?.status === "found" && album.album.visible ? `/gallery/${album.album.id}` : null

    // After a failed save, the next change makes the form simply unsaved again.
    useEffect(() => {
        const subscription = form.watch(() => setHasFailed(false))
        return () => subscription.unsubscribe()
    }, [form])

    // On phones the tabs scroll sideways.
    useEffect(() => {
        const list = tabListRef.current
        const tab = list?.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
        if (list && tab) list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2
    }, [activeTab])

    // Runs once the field's tab and section are open.
    useEffect(() => {
        const box = attention && formRef.current?.querySelector<HTMLElement>(`[data-field="${attention.field}"]`)
        const target = box?.querySelector<HTMLElement>('[aria-invalid="true"]')
            ?? box?.querySelector<HTMLElement>('input:not([type="file"]), textarea, button, [role="button"]')
        target?.focus({ preventScroll: true })
        target?.scrollIntoView({ block: "center" })
    }, [attention])

    // The preview takes the form's place below 1280px, so return to where the admin was.
    useLayoutEffect(() => {
        window.scrollTo(0, isPreviewing ? 0 : formScroll.current)
    }, [isPreviewing])

    function togglePreview() {
        if (!isPreviewing) formScroll.current = window.scrollY
        setIsPreviewing(!isPreviewing)
    }

    function openTab(tab: EventTab) {
        formScroll.current = 0
        setActiveTab(tab)
        setIsPreviewing(false)
        window.scrollTo(0, 0)
    }

    /** Open the first field that needs attention, wherever it is. */
    function showErrors(names: string[]) {
        setHasFailed(true)
        const [field] = getFieldsWithErrors(names)
        if (!field) return
        const { tab, group } = FIELD_PLACES[field]
        setActiveTab(tab)
        if (group) setOpenGroups((current) => ({ ...current, [group]: true }))
        setIsPreviewing(false)
        setAttention({ field })
    }

    /** The small copy and suggested colours belong to one flyer, so a change clears them. */
    function changeFlyer(url: string | null) {
        latestFlyer.current = url
        setIsPreparingFlyer(false)
        form.setValue("cover_image", url, { shouldDirty: true, shouldValidate: true })
        for (const name of ["cover_thumbnail", "flyer_background", "flyer_accent"] as const) {
            form.setValue(name, null, { shouldDirty: true })
        }
    }

    async function readFlyer(file: File, url: string) {
        setIsPreparingFlyer(true)
        const { colours, cover_thumbnail, problems } = await prepareFlyer(file, url, { colours: true, copy: true })
        // The flyer may have been removed or replaced in the meantime.
        if (latestFlyer.current !== url) return

        setIsPreparingFlyer(false)
        for (const [name, value] of Object.entries({ ...colours, ...(cover_thumbnail && { cover_thumbnail }) })) {
            form.setValue(name as "cover_thumbnail" | "flyer_background" | "flyer_accent", value, { shouldDirty: true })
        }
        if (problems.length > 0) {
            toast.warning("The flyer was uploaded", { description: `${problems.join(" ")} You can still save, then use “Prepare flyers” on the events page.` })
        }
    }

    async function onSubmit(values: EventFormValues) {
        setIsLoading(true)
        setSaveError(null)
        setHasFailed(false)
        const result = await runAction(() => initialData ? updateEvent(initialData.id, values) : createEvent(values))
        setIsLoading(false)

        if (!result.ok) {
            setSaveError(result.error)
            for (const [name, message] of Object.entries(result.fieldErrors ?? {})) {
                form.setError(name as keyof EventFormValues, { type: "server", message })
            }
            showErrors(Object.keys(result.fieldErrors ?? {}))
            toast.error("Save failed", { description: result.error })
            return
        }

        setIsSaved(true)
        if (result.warning) toast.warning("Event saved", { description: result.warning, duration: Infinity, closeButton: true })
        else toast.success(initialData ? "Event updated successfully" : "Event created successfully")
        router.push("/admin/events")
        router.refresh()
    }

    const fieldsWithErrors = getFieldsWithErrors(Object.keys(form.formState.errors))
    const tabsWithErrors = new Set(fieldsWithErrors.map((name) => FIELD_PLACES[name].tab))

    const saveState = (
        <SaveState
            state={isLoading ? "saving" : isSaved ? "saved" : hasFailed ? "failed" : form.formState.isDirty ? "unsaved" : initialData ? "saved" : "new"}
        />
    )
    const previewButton = (
        <Button type="button" variant="outline" onClick={togglePreview} className="h-11 px-4 xl:hidden">
            {isPreviewing ? <><Pencil className="max-sm:hidden" aria-hidden /> Edit</> : <><Eye className="max-sm:hidden" aria-hidden /> Preview</>}
        </Button>
    )
    const saveButton = (
        <Button type="submit" disabled={isBusy} className="h-11 bg-red-600 px-5 text-white hover:bg-red-700">
            {isBusy && <Loader2 className="animate-spin" aria-hidden />}
            {isLoading ? "Saving…" : isPreparingFlyer ? "Preparing…" : isFlyerUploading || isHeroBusy ? "Uploading…" : "Save"}
        </Button>
    )
    /** Every tab stays in the page, so nothing typed, uploading or undoable is lost. */
    const panel = (tab: EventTab) => ({ value: tab, forceMount: true as const, hidden: activeTab !== tab })

    return (
        <Form {...form}>
            <form
                ref={formRef}
                // The browser cannot point to a field in a closed tab; the schema checks everything.
                noValidate
                onSubmit={form.handleSubmit(onSubmit, (errors) => {
                    showErrors(Object.keys(errors))
                    toast.error("Not saved yet", { description: "Some fields need attention. Their tabs are marked with a warning sign." })
                })}
                className="event-editor flex min-h-svh min-w-0 flex-col bg-white text-ink [--editor-top:56px] md:[--editor-top:109px]"
            >
                <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-black/10 bg-white px-2 sm:gap-4 sm:px-6 lg:px-8">
                    <SidebarTrigger className="size-10 shrink-0 lg:hidden" />
                    <Link
                        href="/admin/events"
                        aria-label="All events"
                        className="flex h-11 min-w-9 shrink-0 items-center justify-center gap-1 rounded-md text-sm font-medium text-ink-muted outline-none hover:text-ink focus-visible:ring-[3px] focus-visible:ring-ring"
                    >
                        <ChevronLeft className="h-5 w-5" aria-hidden />
                        <span className="hidden sm:inline">All events</span>
                    </Link>
                    <h1 title={titleValue || undefined} className="min-w-0 flex-1 truncate text-base font-semibold">
                        {titleValue || (initialData ? "Untitled event" : "New event")}
                    </h1>
                    <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange} disabled={isLoading}>
                                <SelectTrigger data-field="status" aria-label="Status" className="shrink-0 bg-white data-[size=default]:h-10">
                                    <SelectValue>{field.value === "published" ? "Published" : "Draft"}</SelectValue>
                                </SelectTrigger>
                                <SelectContent align="end">
                                    <SelectItem value="draft">Draft (hidden from the public)</SelectItem>
                                    <SelectItem value="published">Published (live on the website)</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    <div className="hidden shrink-0 items-center gap-4 lg:flex">
                        {saveState}
                        {previewButton}
                        {saveButton}
                    </div>
                </header>

                <Tabs value={activeTab} onValueChange={(tab) => openTab(tab as EventTab)} className="block min-w-0 flex-1">
                    <div className="border-b border-black/10 bg-white md:sticky md:top-14 md:z-20">
                        <TabsList
                            ref={tabListRef}
                            aria-label="Event sections"
                            className="relative mx-auto flex h-[52px] w-full max-w-[1068px] justify-start gap-1 overflow-x-auto rounded-none bg-transparent p-0 px-4 [scrollbar-width:none] sm:px-6 lg:px-8"
                        >
                            {EVENT_TABS.map(({ value, label }) => (
                                <TabsTrigger
                                    key={value}
                                    value={value}
                                    // Also leaves the preview when this tab is already the open one.
                                    onClick={() => setIsPreviewing(false)}
                                    className="h-full flex-none rounded-none border-0 border-b-[3px] border-transparent px-3 text-[15px] text-ink-muted hover:text-ink focus-visible:ring-inset focus-visible:ring-ring data-[state=active]:border-red-600 data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-ink data-[state=active]:shadow-none"
                                >
                                    {label}
                                    {tabsWithErrors.has(value) && (
                                        <>
                                            <AlertCircle className="text-red-600" aria-hidden />
                                            <span className="sr-only">, needs attention</span>
                                        </>
                                    )}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </div>

                    <div className="mx-auto grid w-full max-w-[1068px] min-w-0 grid-cols-[minmax(0,1fr)] px-4 pb-12 pt-6 sm:px-6 lg:px-8 xl:grid-cols-[minmax(0,600px)_340px] xl:justify-between xl:gap-x-10">
                        <div className={cn("min-w-0 max-w-[600px]", isPreviewing && "max-xl:hidden")}>
                            {saveError && (
                                <Alert variant="destructive" className="mb-6">
                                    <AlertTitle>The event was not saved</AlertTitle>
                                    <AlertDescription>{saveError} Your changes are still in the form.</AlertDescription>
                                </Alert>
                            )}

                            <TabsContent {...panel("basics")} className="space-y-6">
                                <TextField name="title" label="Title" placeholder="e.g. Women of Virtue Week" />
                                <div className="grid grid-cols-2 gap-4">
                                    <TextField name="start_date" label="Start date" type="date" className="px-2 sm:px-3" />
                                    <TextField name="end_date" label="End date" type="date" className="px-2 sm:px-3" />
                                </div>
                                <TextField name="venue" label="Venue" placeholder="e.g. Main Auditorium, GPCC" />
                                <FormField
                                    control={form.control}
                                    name="cover_image"
                                    render={({ field }) => (
                                        <FormItem data-field="cover_image">
                                            <p className={LABEL}>Flyer</p>
                                            <FormControl>
                                                <ImageUpload
                                                    value={field.value}
                                                    onChange={changeFlyer}
                                                    onUploaded={readFlyer}
                                                    onBusyChange={setIsFlyerUploading}
                                                    disabled={isLoading}
                                                    bucket="events"
                                                    folder="events/posters"
                                                    variant="plain"
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <TextField name="short_description" label="Short description" hint="One or two sentences, shown in the events list." multiline />

                                <div className="border-t border-black/10 pt-4">
                                    <Disclosure label="More options" isOpen={openGroups.more} onOpenChange={(more) => setOpenGroups({ ...openGroups, more })}>
                                        <TextField
                                            name="slug"
                                            label="Web address"
                                            hint={initialData
                                                ? "The last part of the page’s link. Changing it breaks links people already have."
                                                : "The last part of the page’s link. It follows the title."}
                                            autoCapitalize="none"
                                            spellCheck={false}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="event_type"
                                            render={({ field }) => (
                                                <FormItem data-field="event_type">
                                                    <FormLabel className={LABEL}>Event type</FormLabel>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger className={cn(INPUT, "w-full data-[size=default]:h-12")}>
                                                                <SelectValue placeholder="Select type" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            <SelectItem value="week_event">Week event</SelectItem>
                                                            <SelectItem value="season_event">Season event</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <SwitchField name="featured" label="Featured event" hint="Takes the spotlight on the Events page while it is upcoming." disabled={isLoading} />
                                        <SwitchField name="is_homepage_featured" label="Pin to the homepage" disabled={isLoading} />
                                    </Disclosure>
                                </div>
                            </TabsContent>

                            <TabsContent {...panel("details")} className="space-y-8">
                                <FormField
                                    control={form.control}
                                    name="details_rich"
                                    render={({ field, fieldState }) => (
                                        <FormItem data-field="details_rich" className="grid-cols-[minmax(0,1fr)]">
                                            {/* The editor is not an input, so a label element cannot point to it. */}
                                            <p aria-hidden className={LABEL}>Event details</p>
                                            {initialDetails.isDamaged && (
                                                <p role="alert" className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-700">
                                                    The formatted version could not be read, so this is the plain text the page shows. Edit it to replace the damaged version.
                                                </p>
                                            )}
                                            <RichTextEditor
                                                label="Event details"
                                                initialBlocks={initialDetails.blocks}
                                                onChange={field.onChange}
                                                disabled={isLoading}
                                                isInvalid={fieldState.invalid}
                                                describedBy={fieldState.invalid ? "event-details-error" : undefined}
                                            />
                                            {fieldState.error?.message && <p id="event-details-error" role="alert" className="text-sm text-destructive">{fieldState.error.message}</p>}
                                        </FormItem>
                                    )}
                                />
                                <div className={GROUP}>
                                    <EventScheduleField />
                                </div>
                            </TabsContent>

                            <TabsContent {...panel("scripture")} className="space-y-6">
                                <TextField name="theme" label="Theme" placeholder="e.g. Walking in Divine Mercy" />
                                <TextField name="scripture" label="Scripture reference" placeholder="e.g. Psalm 23:1" />
                                <TextField name="scripture_translation" label="Translation" placeholder="e.g. NKJV" maxLength={40} />
                                <TextField
                                    name="scripture_text"
                                    label="Verse"
                                    hint="Quote marks are added for you. Without a verse, the page shows only the reference."
                                    maxLength={1000}
                                    multiline
                                />
                            </TabsContent>

                            <TabsContent {...panel("look")}>
                                <EventHeroField
                                    disabled={isLoading}
                                    album={album}
                                    onRetryAlbum={retryAlbum}
                                    onBusyChange={setIsHeroBusy}
                                    isCustomising={openGroups.colours}
                                    onCustomisingChange={(colours) => setOpenGroups({ ...openGroups, colours })}
                                />
                            </TabsContent>

                            <TabsContent {...panel("photos")}>
                                <EventPhotosField
                                    disabled={isLoading}
                                    savedEvent={initialData ? { id: initialData.id, hasAlbum: initialData.gallery_album_id !== null } : undefined}
                                />
                            </TabsContent>
                        </div>

                        <aside
                            aria-label="Preview"
                            className={cn(
                                "min-w-0 xl:sticky xl:top-[calc(var(--editor-top)+24px)] xl:max-h-[calc(100svh-var(--editor-top)-48px)] xl:self-start xl:overflow-y-auto",
                                !isPreviewing && "max-xl:hidden",
                            )}
                        >
                            <EventPreview galleryHref={galleryHref} />
                        </aside>
                    </div>
                </Tabs>

                <div
                    ref={bottomBarRef}
                    className="sticky bottom-0 z-30 flex items-center gap-2 border-t border-black/10 bg-white px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 sm:px-6 lg:hidden"
                >
                    <div className="min-w-0 flex-1">{saveState}</div>
                    {previewButton}
                    {saveButton}
                </div>
            </form>
        </Form>
    )
}

const SAVE_STATES = {
    new: { label: "Not saved yet", icon: Circle, className: "text-ink-muted" },
    saved: { label: "Saved", icon: Check, className: "text-ink-muted" },
    unsaved: { label: "Unsaved changes", icon: Circle, className: "text-ink" },
    saving: { label: "Saving…", icon: Loader2, className: "text-ink-muted [&>svg]:animate-spin" },
    failed: { label: "Couldn’t save", icon: AlertCircle, className: "text-red-600" },
}

function SaveState({ state }: { state: keyof typeof SAVE_STATES }) {
    const { label, icon: Icon, className } = SAVE_STATES[state]
    return (
        <p role="status" className={cn("flex items-center gap-1.5 text-sm font-medium leading-tight", className)}>
            <Icon className="h-4 w-4 shrink-0" aria-hidden /> {label}
        </p>
    )
}
