"use client"

import Link from "next/link"
import { ArrowRight, Play } from "lucide-react"
import { SermonsSwiper } from "@/components/sermons/sermons-swiper"
import { PageContainer } from "@/components/layout/page-container"
import { EditableSection, EditableText } from "@/components/design-mode/editable"
import { Reveal } from "@/components/motion/reveal"
import type { Sermon } from "@/lib/types/database"

interface FeaturedSermonsProps {
  sermons: Sermon[]
}

/**
 * Standalone homepage section showcasing the admin-selected spotlight
 * sermons (0–6). Reuses the same SermonsSwiper carousel as the Media
 * Center Sermons page so the visual effect, coverflow, pagination,
 * navigation, and mobile swipe behaviour are identical. Shows an
 * understated fallback when no sermon is spotlighted.
 */
export function FeaturedSermons({ sermons }: FeaturedSermonsProps) {
  return (
    <EditableSection
      id="home.featured-sermons"
      label="Featured Sermons"
      pageKey="home"
      className="w-full"
    >
      <PageContainer className="py-5">
        <Reveal className="mx-auto max-w-2xl text-center">
          <div className="glass-panel inline-block max-w-full rounded-3xl px-6 py-5 sm:px-10 sm:py-7">
            <p
              className="font-display font-semibold text-red-600"
              style={{ fontSize: "clamp(1.15rem,1.8vw,1.5rem)" }}
            >
              Featured sermons
            </p>
            <EditableText
              id="home.featured-sermons.heading"
              label="Featured Sermons Heading"
              pageKey="home"
              as="h2"
              className="mt-2 h-section text-ink"
            >
              The Word for today.
            </EditableText>
          </div>
        </Reveal>

        {sermons.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center py-16 px-6 text-center rounded-2xl border border-dashed border-black/10 bg-black/5">
            <Play className="h-10 w-10 text-ink-muted/50 mb-4" />
            <p className="text-sm font-medium text-ink">Featured sermons coming soon</p>
            <p className="text-xs text-ink-muted mt-1 max-w-xs">
              We are preparing our next messages. Check back soon!
            </p>
          </div>
        ) : (
          <SermonsSwiper
            sermons={sermons}
            initialSlide={sermons.length > 1 ? 1 : 0}
            compact
          />
        )}

        <div className="text-center">
          <Link
            href="/media-center/sermons"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-deep)] max-lg:text-white hover:underline"
          >
            View all sermons <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </PageContainer>
    </EditableSection>
  )
}
