"use client"

import { useState } from "react"
import Image from "next/image"
import { Swiper, SwiperSlide } from "swiper/react"
import { Autoplay, EffectFade } from "swiper/modules"
import type { Swiper as SwiperType } from "swiper"
import { cn } from "@/lib/utils"
import "swiper/css"
import "swiper/css/effect-fade"

type Photo = {
  src: string
  alt: string
  /** object-position class, to keep faces and hands in the crop */
  position?: string
}

/**
 * Every frame fills the hero. One photo is a horizontal frame. Two photos are a square pair:
 * side by side from lg up, and only the first one on phones and portrait tablets.
 */
type Frame = readonly [Photo] | readonly [Photo, Photo]

/** Shown below lg in place of the last frame, whose group shot does not suit a narrow screen. */
const LAST_FRAME_MOBILE: Photo = {
  src: "/images/hero/hero-joy.jpg",
  alt: "A woman smiling during a service",
  position: "object-[center_15%]",
}

const FRAMES: Frame[] = [
  [
    {
      src: "/images/hero/hero-worship.jpg",
      alt: "A man worshipping with both arms raised",
      position: "object-[40%_top] max-lg:object-[35%_top]",
    },
  ],
  [
    {
      src: "/images/hero/hero-prayer.jpg",
      alt: "A woman praying with her hands clasped",
      position: "object-[center_20%]",
    },
    {
      src: "/images/hero/hero-praise.jpg",
      alt: "A man in GPCC cloth raising his hand in praise",
      position: "object-[15%_top]",
    },
  ],
  [
    {
      src: "/images/hero/hero-congregation.jpg",
      alt: "Women in the congregation listening and taking notes",
      position: "object-[33%_20%] max-lg:object-[49%_20%]",
    },
  ],
  [
    {
      src: "/images/hero/hero-preaching.jpg",
      alt: "A pastor preaching with a microphone",
      position: "object-[center_15%] max-lg:object-[45%_15%]",
    },
    {
      src: "/images/hero/hero-joy.jpg",
      alt: "A woman smiling during a service",
      position: "object-[center_15%]",
    },
  ],
  [
    {
      src: "/images/hero/hero-youth.jpg",
      alt: "Young people seated together during a service",
      position: "object-[50%_30%] max-lg:object-[47%_30%]",
    },
  ],
]

export function HeroCarousel() {
  const [swiper, setSwiper] = useState<SwiperType | null>(null)
  const [active, setActive] = useState(0)
  // The photos are full quality, so each frame loads one step ahead instead of all at once.
  const [loadedTo, setLoadedTo] = useState(1)

  return (
    <div className="absolute inset-0 select-none overflow-hidden bg-[#0f1f38] lg:bg-slate-950">
      <Swiper
        modules={[Autoplay, EffectFade]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        speed={700}
        autoplay={{
          // Includes the 0.7s fade. After the last frame Swiper returns to the first by itself.
          delay: 3800,
          disableOnInteraction: false,
          // Time from the clock, not the fade's end event, which can be missed and stall the slider.
          waitForTransition: false,
        }}
        onSwiper={setSwiper}
        onSlideChange={(s) => {
          setActive(s.activeIndex)
          setLoadedTo((n) => Math.max(n, s.activeIndex + 1))
        }}
        className="h-[var(--hero-photo)] w-full lg:h-full"
      >
        {FRAMES.map((frame, i) => (
          <SwiperSlide key={frame[0].src}>
            <div className={cn("grid h-full w-full", frame.length === 2 && "lg:grid-cols-2")}>
              {(i === FRAMES.length - 1 ? [...frame, LAST_FRAME_MOBILE] : frame).map((photo, j) => (
                <div
                  key={photo.src}
                  className={cn(
                    "relative h-full overflow-hidden",
                    photo === LAST_FRAME_MOBILE
                      ? "lg:hidden"
                      : (j > 0 || i === FRAMES.length - 1) && "max-lg:hidden"
                  )}
                >
                  {i <= loadedTo && (
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      className={cn("object-cover", photo.position)}
                      priority={i === 0}
                      sizes={frame.length === 2 ? "(min-width: 1024px) 50vw, 100vw" : "100vw"}
                    />
                  )}
                </div>
              ))}
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Own dots: globals.css moves .swiper-pagination below the slider, where this box clips it. */}
      <div className="absolute inset-x-0 bottom-5 z-20 flex justify-center lg:inset-x-auto lg:bottom-12 lg:right-10 xl:right-12 min-[2200px]:right-16">
        {FRAMES.map((frame, i) => (
          <button
            key={frame[0].src}
            type="button"
            onClick={() => swiper?.slideTo(i)}
            aria-label={`Show hero slide ${i + 1}`}
            aria-current={active === i}
            className="px-1 py-2"
          >
            <span
              className={cn(
                "block h-2 rounded-full shadow transition-all duration-300",
                active === i ? "w-6 bg-white" : "w-2 bg-white/60"
              )}
            />
          </button>
        ))}
      </div>
    </div>
  )
}
