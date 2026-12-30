"use client"

import { useRef, useState, type ComponentProps } from "react"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react"
import { MINISTRIES } from "@/lib/site"
import { PillButton } from "@/components/ui/pill-button"
import { cn } from "@/lib/utils"

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react'
import { EffectFade } from 'swiper/modules'
import type { Swiper as SwiperType } from 'swiper'

// Swiper styles
import 'swiper/css'
import 'swiper/css/effect-fade'

const ENGRAVING = "url(/images/media/cta-primary-engraving.svg)"

/** Primary button with rounded corners and the engraving artwork laid over it. */
function EngravedButton({ children, className, ...props }: ComponentProps<typeof PillButton>) {
    return (
        <PillButton {...props} variant="primary" className={cn("relative overflow-hidden rounded-xl", className)}>
            {/* The artwork is dark at 16% opacity: invert it for the navy fill, and stack it so the lines read. */}
            <span
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-cover bg-center invert"
                style={{ backgroundImage: `${ENGRAVING}, ${ENGRAVING}, ${ENGRAVING}` }}
            />
            <span className="relative inline-flex items-center gap-1.5">{children}</span>
        </PillButton>
    )
}

export function MinistriesScroll() {
    const swiperRef = useRef<SwiperType>(null)
    const mobileSwiperRef = useRef<SwiperType>(null)
    const [activeIndex, setActiveIndex] = useState(0)

    const count = MINISTRIES.length + 1

    const textVariants = {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -20 }
    }

    return (
        <div className="relative w-full">
            {/* Viewport Container */}
            <div className="relative w-full overflow-hidden flex flex-col items-center z-10">

                {/* 1. DESKTOP LAYOUT (xl+) */}
                <div className="hidden xl:flex min-h-[100dvh] w-full flex-col items-center justify-center px-8 xl:px-10 2xl:px-12 min-[2200px]:px-16 pt-[calc(var(--header-height)+0.75rem)] pb-4 gap-5">
                    {/* Heading Card */}
                    <div className="w-full max-w-[calc(100vw-5rem)] 2xl:max-w-[calc(100vw-6rem)] min-[2200px]:max-w-[calc(100vw-8rem)] rounded-2xl glass-panel px-6 py-4 text-center shrink-0">
                        <p className="font-display font-semibold text-red-600 text-lg">
                            Our Ministries
                        </p>
                        <h2 className="mt-1 font-display font-semibold text-ink leading-tight"
                            style={{ fontSize: "clamp(1.3rem, 4vw, 1.8rem)" }}>
                            Find your people. Find your purpose.
                        </h2>
                    </div>

                    <div className="w-full max-w-[calc(100vw-5rem)] 2xl:max-w-[calc(100vw-6rem)] min-[2200px]:max-w-[calc(100vw-8rem)] shrink-0 overflow-hidden rounded-3xl glass-panel-strong border-white/10 shadow-2xl">
                        <Swiper
                            modules={[EffectFade]}
                            effect="fade"
                            fadeEffect={{ crossFade: true }}
                            speed={800}
                            allowTouchMove={false}
                            onSwiper={(swiper) => {
                                swiperRef.current = swiper
                            }}
                            onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
                            className="w-full"
                        >
                            {MINISTRIES.map((m, index) => (
                                <SwiperSlide key={m.name}>
                                    <div className="grid h-[clamp(430px,calc(100dvh-var(--header-height)-12.5rem),820px)] xl:grid-cols-[1.08fr_0.92fr] 2xl:grid-cols-[1.1fr_0.9fr] min-[2200px]:grid-cols-[1.12fr_0.88fr]">
                                        <div className="relative h-full overflow-hidden">
                                            <div className="absolute inset-0 w-full h-full">
                                                <Image
                                                    src={m.image || "/images/media/men-ministry.webp"}
                                                    alt={m.name}
                                                    fill
                                                    className="object-cover object-[center_20%]"
                                                    unoptimized
                                                    sizes="(min-width: 2200px) 56vw, (min-width: 1536px) 55vw, 54vw"
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                                            </div>
                                        </div>
                                        <div className="relative flex h-full items-center justify-center px-10 py-8 xl:px-12 2xl:px-16 min-[2200px]:px-20">
                                            <AnimatePresence mode="wait">
                                                {activeIndex === index && (
                                                    <motion.div
                                                        key={`desktop-text-${index}`}
                                                        variants={textVariants}
                                                        initial="initial"
                                                        animate="animate"
                                                        exit="exit"
                                                        transition={{ duration: 0.5, ease: "easeOut" }}
                                                        className="w-full max-w-[640px] 2xl:max-w-[720px] min-[2200px]:max-w-[820px] text-center mx-auto"
                                                    >
                                                        <h3 className="text-ink text-balance font-display font-semibold leading-[1.08] text-[clamp(2.25rem,3vw,3.25rem)] 2xl:text-[clamp(2.5rem,2.8vw,3.5rem)] min-[2200px]:text-[3.75rem]">{m.name}</h3>
                                                        <p className="mt-4 text-ink-muted text-[clamp(1rem,1.15vw,1.25rem)] 2xl:text-[1.35rem] min-[2200px]:text-[1.5rem] leading-relaxed">{m.description}</p>
                                                        <EngravedButton href="/ministries" className="mt-6" ariaLabel={`Explore the ${m.name}`}>
                                                            Explore <ArrowUpRight className="h-4 w-4" />
                                                        </EngravedButton>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </div>
                                </SwiperSlide>
                            ))}

                            {/* CTA Slide */}
                            <SwiperSlide key="cta">
                                <div className="grid h-[clamp(430px,calc(100dvh-var(--header-height)-12.5rem),820px)] xl:grid-cols-[1.08fr_0.92fr] 2xl:grid-cols-[1.1fr_0.9fr] min-[2200px]:grid-cols-[1.12fr_0.88fr]">
                                    <div className="relative h-full overflow-hidden">
                                        <div className="absolute inset-0 w-full h-full">
                                            <Image
                                                src="/images/media/MINCTA.jpg"
                                                alt="Find Your Place"
                                                fill
                                                className="object-cover object-[center_20%]"
                                                unoptimized
                                                sizes="(min-width: 2200px) 56vw, (min-width: 1536px) 55vw, 54vw"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                                        </div>
                                    </div>
                                    <div className="relative flex h-full min-h-0 items-center justify-center px-8 py-6 xl:px-10 2xl:px-14 min-[2200px]:px-16">
                                        <AnimatePresence mode="wait">
                                            {activeIndex === MINISTRIES.length && (
                                                <motion.div
                                                    key="desktop-cta"
                                                    variants={textVariants}
                                                    initial="initial"
                                                    animate="animate"
                                                    exit="exit"
                                                    transition={{ duration: 0.5, ease: "easeOut" }}
                                                    className="w-full max-w-[760px] 2xl:max-w-[880px] min-[2200px]:max-w-[980px] max-h-full text-center mx-auto flex flex-col items-center justify-center"
                                                >
                                                    <h3 className="font-display font-semibold text-ink text-pretty leading-[1.08] text-[clamp(34px,min(3.2vw,5.4dvh),68px)]">Every ministry has a seat with your name on it.</h3>
                                                    <div className="mt-4 space-y-3">
                                                        <p className="text-ink-muted leading-relaxed text-[clamp(16px,min(1.4vw,2.3dvh),30px)]">
                                                            Whether you&apos;re stepping in for the first time or looking to go
                                                            deeper in your faith journey, our ministries are open, welcoming,
                                                            and waiting for you. You won&apos;t regret walking through those doors.
                                                        </p>
                                                        <p className="italic text-ink-muted/70 text-sm 2xl:text-base min-[2200px]:text-lg">
                                                            Come as you are. Leave changed.
                                                        </p>
                                                    </div>
                                                    <div className="mt-5 flex flex-wrap items-center justify-center gap-3 2xl:gap-4">
                                                        <EngravedButton href="#service-times" size="md">
                                                            Visit Us This Sunday
                                                        </EngravedButton>
                                                        <PillButton href="/ministries" variant="ghost" size="md" className="!px-0 underline-offset-4 hover:underline">
                                                            Explore All Ministries
                                                        </PillButton>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            </SwiperSlide>
                        </Swiper>
                    </div>

                    {/* Desktop Control Bar */}
                    <div className="flex items-center gap-8 z-20">
                        <button
                            onClick={() => swiperRef.current?.slidePrev()}
                            className="p-2 rounded-full border border-ink/10 hover:bg-ink/5 transition-colors group"
                            aria-label="Previous slide"
                        >
                            <ChevronLeft className="w-6 h-6 text-ink-muted group-hover:text-ink" />
                        </button>

                        <div className="flex gap-3">
                            {Array.from({ length: count }).map((_, index) => {
                                const isActive = activeIndex === index
                                return (
                                    <button
                                        key={index}
                                        onClick={() => {
                                            swiperRef.current?.slideTo(index)
                                            setActiveIndex(index)
                                        }}
                                        className="group focus:outline-none"
                                        aria-label={`Go to slide ${index + 1}`}
                                    >
                                        <div className={`rounded-full transition-all duration-500 ${isActive
                                            ? "w-8 h-2 bg-red-600"
                                            : "w-1.5 h-1.5 bg-ink-muted/20 group-hover:bg-ink-muted/40"
                                            }`} />
                                    </button>
                                )
                            })}
                        </div>

                        <button
                            onClick={() => swiperRef.current?.slideNext()}
                            className="p-2 rounded-full border border-ink/10 hover:bg-ink/5 transition-colors group"
                            aria-label="Next slide"
                        >
                            <ChevronRight className="w-6 h-6 text-ink-muted group-hover:text-ink" />
                        </button>
                    </div>
                </div>

                {/* 2. MOBILE/TABLET LAYOUT (<xl) */}
                <div className="flex xl:hidden w-full flex-col gap-3 pt-[72px] pb-12 px-6 z-10">
                    {/* Heading Card */}
                    <div className="w-full rounded-2xl glass-panel px-6 py-5 text-center shrink-0">
                        <p className="font-display font-semibold text-red-600 text-xl uppercase tracking-wide">
                            Our Ministries
                        </p>
                        <h2 className="mt-1 font-display font-semibold text-ink leading-tight"
                            style={{ fontSize: "clamp(1.3rem, 4vw, 1.8rem)" }}>
                            Find your people. Find your purpose.
                        </h2>
                    </div>

                    <div className="w-full">
                        <Swiper
                            slidesPerView={1.15}
                            spaceBetween={12}
                            onSwiper={(swiper) => {
                                mobileSwiperRef.current = swiper
                            }}
                            onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
                            className="w-full !overflow-visible"
                        >
                            {MINISTRIES.map((m, index) => (
                                <SwiperSlide key={m.name}>
                                    <div className="flex flex-col gap-3">
                                        {/* Media Panel */}
                                        <div className="relative w-full h-[30vh] rounded-2xl overflow-hidden glass-panel shadow-xl">
                                            <Image
                                                src={m.image || "/images/media/men-ministry.webp"}
                                                alt={m.name}
                                                fill
                                                className="object-cover"
                                                sizes="90vw"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
                                        </div>

                                        {/* Narrative Text Panel */}
                                        <div className="relative w-full rounded-2xl glass-panel shadow-lg flex flex-col overflow-hidden h-auto min-h-[220px] px-5 pt-5 pb-10 text-center items-center">
                                            <AnimatePresence mode="wait">
                                                {activeIndex === index && (
                                                    <motion.div
                                                        key={`mobile-text-${index}`}
                                                        variants={textVariants}
                                                        initial="initial"
                                                        animate="animate"
                                                        exit="exit"
                                                        transition={{ duration: 0.4, ease: "easeOut" }}
                                                        className="space-y-3"
                                                    >
                                                        <h3 className="font-display font-bold leading-tight text-ink text-xl">{m.name}</h3>
                                                        <p className="text-sm text-ink-muted leading-relaxed line-clamp-4">{m.description}</p>
                                                        <EngravedButton href="/ministries" size="sm" ariaLabel={`Explore the ${m.name}`}>
                                                            Explore <ArrowUpRight className="h-4 w-4" />
                                                        </EngravedButton>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>

                                            {/* Pinned Mobile Dots */}
                                            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
                                                {Array.from({ length: count }).map((_, dotIndex) => {
                                                    const isActive = activeIndex === dotIndex
                                                    return (
                                                        <div
                                                            key={dotIndex}
                                                            className={`rounded-full transition-all duration-500 ${isActive
                                                                ? "w-8 h-1.5 bg-red-600"
                                                                : "w-1.5 h-1.5 bg-ink-muted/20"
                                                                }`}
                                                        />
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                </SwiperSlide>
                            ))}

                            {/* CTA Slide */}
                            <SwiperSlide key="cta">
                                <div className="flex flex-col gap-3">
                                    <div className="relative w-full h-[30vh] rounded-2xl overflow-hidden glass-panel shadow-xl">
                                        <Image
                                            src="/images/media/MINCTA.jpg"
                                            alt="Find Your Place"
                                            fill
                                            className="object-cover"
                                            sizes="90vw"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
                                    </div>

                                    <div className="relative w-full rounded-2xl glass-panel shadow-lg flex flex-col overflow-hidden h-auto min-h-[300px] px-5 pt-5 pb-10 text-center items-center">
                                        <AnimatePresence mode="wait">
                                            {activeIndex === MINISTRIES.length && (
                                                <motion.div
                                                    key="mobile-cta"
                                                    variants={textVariants}
                                                    initial="initial"
                                                    animate="animate"
                                                    exit="exit"
                                                    transition={{ duration: 0.4, ease: "easeOut" }}
                                                    className="space-y-4"
                                                >
                                                    <h3 className="font-display font-bold leading-tight text-ink text-xl">Every ministry has a seat with your name on it.</h3>
                                                    <p className="text-sm text-ink-muted leading-relaxed">
                                                        Whether you're stepping in for the first time or looking to go deeper in your faith journey, our ministries are open, welcoming, and waiting for you.
                                                    </p>
                                                    <p className="text-xs italic text-ink-muted/70">
                                                        Come as you are. Leave changed.
                                                    </p>
                                                    <div className="flex flex-col gap-2 pt-1 w-full">
                                                        <EngravedButton href="#service-times" size="sm" className="w-full">
                                                            Visit Us This Sunday
                                                        </EngravedButton>
                                                        <PillButton href="/ministries" variant="ghost" size="sm" className="w-full">
                                                            Explore All Ministries
                                                        </PillButton>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        {/* Pinned Mobile Dots */}
                                        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
                                            {Array.from({ length: count }).map((_, dotIndex) => {
                                                const isActive = activeIndex === dotIndex
                                                return (
                                                    <div
                                                        key={dotIndex}
                                                        className={`rounded-full transition-all duration-500 ${isActive
                                                            ? "w-8 h-1.5 bg-red-600"
                                                            : "w-1.5 h-1.5 bg-ink-muted/20"
                                                            }`}
                                                    />
                                                )
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </SwiperSlide>
                        </Swiper>
                    </div>
                </div>
            </div>
        </div>
    )
}
