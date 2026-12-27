"use client"

import { useTransition } from "react"
import { AlertCircle, RotateCcw } from "lucide-react"
import { AlbumShell } from "./_components/album-shell"

export default function AlbumError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
    const [isRetrying, startRetry] = useTransition()

    return (
        <AlbumShell>
            <div role="alert" className="mx-auto mt-10 max-w-2xl rounded-3xl glass-panel-strong px-6 py-16 text-center">
                <AlertCircle className="mx-auto h-8 w-8 text-[var(--accent-gold)]" aria-hidden />
                <h1 className="mt-6 h-section text-ink">Photos unavailable</h1>
                <p className="mt-4 body-lg text-ink-muted">
                    We couldn&apos;t load this gallery just now. Please try again in a moment.
                </p>
                <button
                    type="button"
                    disabled={isRetrying}
                    onClick={() => startRetry(() => retry())}
                    className="mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--accent-deep)] px-5 py-2.5 text-sm font-medium uppercase tracking-[0.14em] text-white hover:brightness-110 disabled:opacity-60"
                >
                    <RotateCcw className="h-4 w-4" aria-hidden /> {isRetrying ? "Trying..." : "Try again"}
                </button>
            </div>
        </AlbumShell>
    )
}
