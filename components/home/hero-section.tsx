"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronDown } from "lucide-react"
import { SITE } from "@/lib/site"
import { ease } from "@/lib/motion"
import { PillButton } from "@/components/ui/pill-button"
import { HeroCarousel } from "@/components/home/hero-carousel"
import { EditableSection, EditableText } from "@/components/design-mode/editable"
import { EMPTY_CONFIG, useDesignConfig, useDesignMode } from "@/lib/design-mode/store"
import { ScheduleModal } from "@/components/home/schedule-modal"

export function HeroSection() {
  const [showSchedule, setShowSchedule] = useState(false)
  const activePageKey = useDesignMode((s) => s.activePageKey)
  const config =
    useDesignConfig((s) => s.configs[activePageKey]?.["home.hero"]) ?? EMPTY_CONFIG
  const heightVh = (config.height as number | undefined) ?? 100
  const overlay = ((config.overlay as number | undefined) ?? 50) / 100
  const ctaAlign = (config.ctaAlign as string | undefined) ?? "left"

  const align =
    ctaAlign === "center"
      ? "items-center text-center"
      : ctaAlign === "right"
        ? "items-end text-right"
        : "items-start text-left"

  return (
    <EditableSection
      id="home.hero"
      label="Hero"
      pageKey="home"
      className="relative isolate flex w-full flex-col items-center justify-center overflow-hidden"
    >
      <div
        className="relative flex w-full flex-col justify-end [--hero-photo:max(220px,min(62svh,calc(100svh-310px)))] md:[--hero-photo:max(220px,calc(100svh-258px))]"
        style={{ minHeight: `${heightVh}dvh` }}
      >
        <HeroCarousel />

        {/* Shade for the header and the text. The middle stays clear so faces keep their colour. */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-48 bg-gradient-to-b from-black/80 via-black/45 to-transparent"
          aria-hidden
        />
        {/* Below lg the photo is only --hero-photo tall, leaving room for the text, and melts into the dark panel that holds the text. */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-[calc(var(--hero-photo)+1px)] bg-gradient-to-t from-[#0f1f38] from-[2%] to-transparent to-[32%] lg:hidden"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] hidden h-3/4 lg:block bg-gradient-to-t from-black via-black/60 to-transparent"
          style={{ opacity: 0.6 + overlay * 0.4 }}
          aria-hidden
        />

        {/* Lets swipes through to the slider; only the buttons take clicks. */}
        <div
          className={`pointer-events-none relative z-10 mx-auto flex w-full max-w-[2200px] flex-col px-5 pb-16 pt-[calc(var(--hero-photo)-3.5rem)] text-white lg:pt-[calc(var(--header-height)+2rem)] sm:px-6 lg:px-10 lg:pb-12 xl:px-12 min-[2200px]:px-16 ${align}`}
        >
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 0.95, y: 0 }}
            transition={{ duration: 0.7, ease, delay: 0.1 }}
            className="font-display italic leading-tight text-[clamp(22px,min(2.4vw,4.4dvh),48px)]"
          >
            Welcome to the
          </motion.p>

          <EditableText
            id="home.hero.title"
            label="Hero Title"
            pageKey="home"
            as="h1"
            className="mt-1 text-balance font-display font-semibold"
          >
            <motion.span
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease, delay: 0.18 }}
              className="block text-[clamp(40px,min(5.2vw,9.5dvh),104px)] leading-none tracking-[-0.02em]"
            >
              {SITE.name}
            </motion.span>
          </EditableText>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 0.9, y: 0 }}
            transition={{ duration: 0.7, ease, delay: 0.32 }}
            className="mt-4 max-w-[62ch] leading-relaxed text-[clamp(14px,min(1.15vw,2dvh),22px)] lg:mt-5"
            style={{ fontFamily: "var(--font-quantico)" }}
          >
            We are a Bible-Believing, life giving, Charismatic, and Pentecostal Church. Our goal is to infuse life and God&apos;s love into people and families through powerful Worship and Bible Teaching services that are relevant to today&apos;s world.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease, delay: 0.5 }}
            className="pointer-events-auto mt-6 flex flex-wrap gap-3 lg:mt-7 lg:gap-4"
          >
            <PillButton onClick={() => setShowSchedule(true)} variant="primary" size="md">
              Visit Us
            </PillButton>
            <PillButton href="/media-center" variant="outline" size="md" className="backdrop-blur-sm">
              Watch Live
            </PillButton>
          </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {showSchedule && <ScheduleModal onClose={() => setShowSchedule(false)} />}
      </AnimatePresence>
    </EditableSection>
  )
}
