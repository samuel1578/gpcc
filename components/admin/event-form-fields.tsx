"use client"

import { useId, type ComponentProps, type ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { useFormContext, type FieldPathByValue } from "react-hook-form"
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { EventFormValues } from "@/lib/validations/event"

export const LABEL = "text-[15px] font-semibold leading-snug text-ink"
export const HINT = "text-sm text-ink-muted"
/** 16px text, because iPhones zoom in on anything smaller. */
export const INPUT = "h-12 bg-white text-base md:text-base"
/** A group of fields, set apart by space and a thin line. */
export const GROUP = "space-y-6 border-t border-black/10 pt-8"

interface TextFieldProps extends Omit<ComponentProps<"input">, "name"> {
    name: FieldPathByValue<EventFormValues, string | null | undefined>
    label: string
    hint?: ReactNode
    multiline?: boolean
}

/** `data-field` lets the form find the field that needs attention. */
export function TextField({ name, label, hint, multiline, className, ...props }: TextFieldProps) {
    const { control } = useFormContext<EventFormValues>()
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem data-field={name} className="min-w-0 content-start">
                    <FormLabel className={LABEL}>{label}</FormLabel>
                    <FormControl>
                        {multiline
                            ? <Textarea {...props as ComponentProps<"textarea">} {...field} value={field.value ?? ""} className={cn("min-h-[104px] bg-white text-base md:text-base", className)} />
                            : <Input {...props} {...field} value={field.value ?? ""} className={cn(INPUT, className)} />}
                    </FormControl>
                    {hint && <FormDescription className={HINT}>{hint}</FormDescription>}
                    <FormMessage />
                </FormItem>
            )}
        />
    )
}

interface SwitchFieldProps {
    name: "featured" | "is_homepage_featured"
    label: string
    hint?: string
    disabled: boolean
}

export function SwitchField({ name, label, hint, disabled }: SwitchFieldProps) {
    const { control } = useFormContext<EventFormValues>()
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem data-field={name} className="flex min-h-12 items-center justify-between gap-4">
                    <div className="space-y-1">
                        <FormLabel className={LABEL}>{label}</FormLabel>
                        {hint && <FormDescription className={HINT}>{hint}</FormDescription>}
                    </div>
                    <FormControl>
                        <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={disabled}
                            className="h-[26px] w-[44px] [&>span]:size-[22px]"
                        />
                    </FormControl>
                </FormItem>
            )}
        />
    )
}

interface DisclosureProps {
    label: string
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
    /** Shown beside the button. */
    action?: ReactNode
    children: ReactNode
}

/** A section that opens on request. Its fields stay in the page, so they keep their values and errors. */
export function Disclosure({ label, isOpen, onOpenChange, action, children }: DisclosureProps) {
    const id = useId()
    return (
        <div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={id}
                    onClick={() => onOpenChange(!isOpen)}
                    className={cn(LABEL, "-ml-1 flex min-h-11 items-center gap-1.5 rounded-md pr-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring")}
                >
                    <ChevronRight aria-hidden className={cn("h-5 w-5 transition-transform", isOpen && "rotate-90")} />
                    {label}
                </button>
                {action}
            </div>
            <div id={id} hidden={!isOpen} className="space-y-6 pt-4">{children}</div>
        </div>
    )
}
