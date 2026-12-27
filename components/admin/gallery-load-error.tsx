"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, Loader2, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Shown instead of gallery content while the gallery service is unreachable. */
export function GalleryLoadError({ message }: { message: string }) {
    const router = useRouter()
    const [isRetrying, startRetry] = useTransition()

    return (
        <div role="alert" className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-black/5 p-8 text-center">
            <AlertCircle className="h-8 w-8 text-red-600 mb-3" aria-hidden />
            <h2 className="font-display text-xl font-semibold text-ink">Gallery unavailable</h2>
            <p className="mt-2 text-ink-muted max-w-sm">{message} Your albums have not been changed.</p>
            <Button
                type="button"
                variant="outline"
                disabled={isRetrying}
                onClick={() => startRetry(() => router.refresh())}
                className="mt-6"
            >
                {isRetrying ? <Loader2 className="animate-spin" /> : <RotateCcw />}
                Retry
            </Button>
        </div>
    )
}
