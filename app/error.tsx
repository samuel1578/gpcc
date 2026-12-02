"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { AlertCircle, ArrowRight, RotateCcw } from "lucide-react"

/** Shown when a page fails to render and no cached copy is available. */
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-10 py-20 lg:py-28">
      <div className="mx-auto max-w-2xl rounded-3xl glass-panel-strong px-6 py-16 text-center sm:px-12 sm:py-20">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
          <AlertCircle className="h-6 w-6" strokeWidth={1.6} aria-hidden />
        </span>
        <h1 ref={headingRef} tabIndex={-1} className="mt-6 h-section text-ink outline-none">
          Something went wrong
        </h1>
        <p role="alert" className="mt-4 body-lg text-ink-muted text-pretty">
          We couldn&apos;t load this page just now. Please try again in a moment.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4 text-sm">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-deep)] px-5 py-2.5 font-medium uppercase tracking-[0.14em] text-white hover:brightness-110"
          >
            <RotateCcw className="h-4 w-4" aria-hidden /> Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-5 py-2.5 font-medium uppercase tracking-[0.14em] text-ink hover:bg-ink/5"
          >
            Back home <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  )
}
