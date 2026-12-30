"use client"

import { motion } from "framer-motion"
import { THEME_2026 } from "@/lib/site"
import { ease } from "@/lib/motion"
import { EditableSection, EditableText } from "@/components/design-mode/editable"
import { PageContainer } from "@/components/layout/page-container"

export function ThemeSection() {
  return (
    <EditableSection
      id="home.theme"
      label="Theme of the Year"
      pageKey="home"
      className="relative w-full overflow-hidden"
    >
      <PageContainer className="py-5">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease }}
          className="gold-glow relative w-full overflow-hidden rounded-3xl glass-panel-dark text-center px-6 py-10 lg:p-[clamp(2rem,5vw,5rem)]"
        >
          <p className="label-cap font-bold text-[var(--accent-gold)]" style={{ fontSize: "clamp(0.875rem,1.3vw,1.35rem)" }}>{THEME_2026.label}</p>

          <EditableText
            id="home.theme.scripture"
            label="Theme Scripture"
            pageKey="home"
            as="h2"
            className="mx-auto mt-3 w-full max-w-[1100px] 2xl:max-w-[1500px] min-[2200px]:max-w-[1900px] font-display font-semibold text-ink-on-dark"
          >
            <div
              className="text-[clamp(1.05rem,5vw,1.35rem)] leading-[1.2] sm:text-[1.55rem] md:text-[2rem] lg:text-[2.75rem] xl:text-[3.25rem] 2xl:text-[3.75rem] min-[2200px]:text-[4.5rem] max-[359px]:text-[0.98rem]"
            >
              <span className="lg:block lg:whitespace-nowrap">
                “Hear the Word, Understand It, Bear Fruit a
              </span>{" "}
              <span className="lg:block lg:whitespace-nowrap">
                Hundredfold, Sixtyfold and a Thirtyfold”
              </span>
            </div>
          </EditableText>

          <p className="mt-3 font-display italic text-[var(--accent-gold-light)]" style={{ fontSize: "clamp(1rem,1.5vw,1.5rem)" }}>
            — {THEME_2026.reference}
          </p>

          {/* Decorative accent line */}
          <div
            aria-hidden
            className="mx-auto mt-6 h-px w-24 bg-gradient-to-r from-transparent via-[var(--accent-gold)] to-transparent opacity-70"
          />
        </motion.div>
      </PageContainer>
    </EditableSection>
  )
}
