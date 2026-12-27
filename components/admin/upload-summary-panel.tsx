import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { UploadSummary } from "@/lib/upload-batch"

interface UploadSummaryPanelProps {
    summary: UploadSummary | null
    /** Set while a batch is running. */
    progress: string | null
    onRetryFailed: () => void
    onRetrySave: () => void
    onDismiss: () => void
}

export function UploadSummaryPanel({ summary, progress, onRetryFailed, onRetrySave, onDismiss }: UploadSummaryPanelProps) {
    if (progress) {
        return (
            <Card className="glass-panel p-6">
                <p role="status" className="flex items-center gap-2 text-sm text-ink">
                    <Loader2 className="h-4 w-4 animate-spin" /> {progress}
                </p>
            </Card>
        )
    }
    if (!summary) return null

    const { added, failed, unsaved, saveError, loginExpired } = summary

    return (
        <Card className="glass-panel p-6 space-y-4">
            <div role="status" className="space-y-1">
                <h4 className="font-display font-semibold text-ink">Upload summary</h4>
                <p className="text-sm text-ink-muted">
                    {added} added, {failed.length} failed
                    {unsaved.length > 0 && `, ${unsaved.length} uploaded but not saved to the album`}
                </p>
            </div>

            {loginExpired && (
                <p className="text-sm text-red-600">
                    Your login expired, so the upload stopped. Photos counted as added are saved.{" "}
                    <a href="/admin/login" target="_blank" rel="noreferrer" className="font-semibold underline">
                        Sign in again in a new tab
                    </a>
                    , then come back here and retry. Keep this page open.
                </p>
            )}

            {saveError && !loginExpired && <p className="text-sm text-red-600">{saveError.error}</p>}

            {failed.length > 0 && (
                <ul className="max-h-60 space-y-1 overflow-y-auto text-sm text-ink-muted">
                    {failed.map(({ file, reason }, index) => (
                        <li key={index} className="break-words">
                            <span className="font-medium text-ink">{file.name}</span>: {reason}
                        </li>
                    ))}
                </ul>
            )}

            <div className="flex flex-wrap gap-2">
                {unsaved.length > 0 && (
                    <Button type="button" size="sm" onClick={onRetrySave} className="bg-red-600 hover:bg-red-700 text-white">
                        Retry save
                    </Button>
                )}
                {failed.length > 0 && (
                    <Button type="button" size="sm" variant="outline" onClick={onRetryFailed}>
                        Retry failed
                    </Button>
                )}
                {unsaved.length === 0 && (
                    <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
                        Dismiss
                    </Button>
                )}
            </div>
        </Card>
    )
}
