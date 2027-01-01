"use client"

import type { PointerEvent } from "react"

interface FocalPointPickerProps {
    src: string
    x: number
    y: number
    disabled: boolean
    onChange: (x: number, y: number) => void
}

const toPercent = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 100)

/** Tap or drag on the photo, or use the two sliders, which also work with a keyboard. */
export function FocalPointPicker({ src, x, y, disabled, onChange }: FocalPointPickerProps) {
    function moveTo(event: PointerEvent<HTMLDivElement>) {
        const box = event.currentTarget.getBoundingClientRect()
        onChange(toPercent((event.clientX - box.left) / box.width), toPercent((event.clientY - box.top) / box.height))
    }

    const sliders = [
        { id: "hero-focal-x", label: "Left to right", value: x, set: (value: number) => onChange(value, y) },
        { id: "hero-focal-y", label: "Top to bottom", value: y, set: (value: number) => onChange(x, value) },
    ]

    return (
        <div className="space-y-3">
            <div
                onPointerDown={(event) => {
                    if (disabled || event.button !== 0) return
                    event.currentTarget.setPointerCapture(event.pointerId)
                    moveTo(event)
                }}
                onPointerMove={(event) => {
                    if (!disabled && event.currentTarget.hasPointerCapture(event.pointerId)) moveTo(event)
                }}
                className="relative w-fit cursor-crosshair touch-none select-none overflow-hidden rounded-xl"
            >
                <img src={src} alt="Phone photo" draggable={false} className="block max-h-[300px] max-w-full" />
                <span
                    aria-hidden
                    style={{ left: `${x}%`, top: `${y}%` }}
                    className="pointer-events-none absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink/50 shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
                />
            </div>
            <p className="text-sm text-ink-muted">Tap or drag to the most important part, such as a face. It stays in view when the photo is cropped.</p>
            <div className="grid gap-3 sm:grid-cols-2">
                {sliders.map(({ id, label, value, set }) => (
                    <label key={id} htmlFor={id} className="space-y-1 text-sm font-medium text-ink-muted">
                        <span className="flex justify-between"><span>{label}</span><span>{value}%</span></span>
                        <input
                            id={id}
                            type="range"
                            min={0}
                            max={100}
                            value={value}
                            disabled={disabled}
                            onChange={(event) => set(Number(event.target.value))}
                            className="h-8 w-full accent-[var(--text-primary)]"
                        />
                    </label>
                ))}
            </div>
        </div>
    )
}
