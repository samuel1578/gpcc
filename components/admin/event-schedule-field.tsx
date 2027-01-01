"use client"

import { Plus, Trash2 } from "lucide-react"
import { useFieldArray, useFormContext } from "react-hook-form"
import { LABEL, TextField } from "@/components/admin/event-form-fields"
import { Button } from "@/components/ui/button"
import type { EventFormValues } from "@/lib/validations/event"

/** Must be inside the event form. */
export function EventScheduleField() {
    const { control } = useFormContext<EventFormValues>()
    const { fields, append, remove } = useFieldArray({ control, name: "schedule" })

    return (
        <div data-field="schedule">
            <h2 className={LABEL}>Schedule</h2>
            {fields.length > 0 && (
                <ol className="mt-2 divide-y divide-black/10">
                    {fields.map((item, index) => (
                        <li key={item.id} className="space-y-4 py-5">
                            <div className="flex items-center justify-between gap-4">
                                <h3 className="text-sm font-medium text-ink-muted">Item {index + 1}</h3>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-label={`Remove schedule item ${index + 1}`}
                                    onClick={() => remove(index)}
                                    className="text-ink-muted"
                                >
                                    <Trash2 aria-hidden /> Remove
                                </Button>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <TextField name={`schedule.${index}.day`} label="Day or date" placeholder="e.g. Mon, Nov 4" />
                                <TextField name={`schedule.${index}.time`} label="Time" placeholder="e.g. 6:00 PM" />
                            </div>
                            <TextField name={`schedule.${index}.title`} label="Session or service" placeholder="e.g. Opening Service" />
                        </li>
                    ))}
                </ol>
            )}
            <Button type="button" variant="outline" onClick={() => append({ day: "", title: "", time: "" })} className="mt-3 h-11">
                <Plus aria-hidden /> Add schedule item
            </Button>
        </div>
    )
}
