"use client"

import { useLayoutEffect, useRef } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { ease } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { EditableText } from "@/components/design-mode/editable"

const STORAGE_KEY = "gpcc-testimony-hero"

/**
 * Phones and tablets show one of the two photos, chosen at random per visitor and remembered.
 * The page is statically cached, so the choice has to happen in the browser.
 */
function pickPhoto(hero: HTMLElement, key: string) {
    let pick: string | null = null
    try {
        pick = localStorage.getItem(key)
    } catch {}
    if (pick !== "1" && pick !== "2") {
        pick = Math.random() < 0.5 ? "1" : "2"
        try {
            localStorage.setItem(key, pick)
        } catch {}
    }
    hero.dataset.photo = pick
}

// Same logic as pickPhoto, run while the HTML is parsed so the wrong photo never paints or downloads.
const PICK_SCRIPT = `(function(h,k){var p=null;try{p=localStorage.getItem(k)}catch(e){}if(p!=="1"&&p!=="2"){p=Math.random()<0.5?"1":"2";try{localStorage.setItem(k,p)}catch(e){}}h.dataset.photo=p})(document.currentScript.parentElement,"${STORAGE_KEY}")`

const PHOTOS = [
    {
        src: "/images/media/testimony-1.jpg",
        alt: "A man praying with one hand raised during a service",
        className: "group-data-[photo=2]/hero:max-lg:hidden",
        position: "object-center",
    },
    {
        src: "/images/media/testimony-2.jpg",
        alt: "A man in a lilac robe with kente trim praying aloud",
        className: "max-lg:hidden group-data-[photo=2]/hero:max-lg:block lg:mt-14",
        position: "object-[53%_center]",
    },
]

export function TestimoniesHero() {
    const heroRef = useRef<HTMLElement>(null)

    // Covers in-app navigation, where inline scripts do not run.
    useLayoutEffect(() => {
        if (heroRef.current && !heroRef.current.dataset.photo) pickPhoto(heroRef.current, STORAGE_KEY)
    }, [])

    return (
        <section
            ref={heroRef}
            suppressHydrationWarning
            className="group/hero relative overflow-hidden bg-[#D0E7FA] text-slate-900"
        >
            <script
                type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
                suppressHydrationWarning
                dangerouslySetInnerHTML={{ __html: PICK_SCRIPT }}
            />
            <div className="mx-auto grid w-full max-w-[1800px] items-center gap-10 px-4 pb-14 pt-[calc(var(--header-height)+2.5rem)] sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:px-10 lg:pb-20 xl:gap-16 xl:px-12">
                <div className="text-center lg:text-left">
                    <motion.p
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 0.85, y: 0 }}
                        transition={{ duration: 0.5, ease }}
                        className="label-cap text-slate-800"
                    >
                        Testimonies
                    </motion.p>
                    <EditableText
                        id="testimonies.title"
                        label="Testimonies Heading"
                        pageKey="testimonies"
                        as="h1"
                        className="mt-4 text-balance font-display font-semibold text-slate-900"
                    >
                        <motion.span
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, ease, delay: 0.1 }}
                            className="block text-[clamp(40px,4.6vw,88px)] leading-[1.05] tracking-[-0.02em]"
                        >
                            Stories of God&apos;s goodness.
                        </motion.span>
                    </EditableText>
                    <motion.p
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, ease, delay: 0.2 }}
                        className="mx-auto mt-6 max-w-xl text-[clamp(16px,1.15vw,26px)] leading-relaxed text-slate-900/80 lg:mx-0"
                    >
                        We overcome by the blood of the Lamb and by the word of our testimony. Read how God is
                        moving in the lives of our community.
                    </motion.p>
                </div>

                <div className="mx-auto grid w-full max-w-[520px] items-start gap-5 lg:max-w-none lg:grid-cols-2 xl:gap-6">
                    {PHOTOS.map((photo) => (
                        <div
                            key={photo.src}
                            className={cn(
                                "relative aspect-square overflow-hidden rounded-3xl shadow-xl",
                                photo.className
                            )}
                        >
                            {/* Lazy on purpose: the photo hidden on phones is then never downloaded. */}
                            <Image
                                src={photo.src}
                                alt={photo.alt}
                                fill
                                loading="lazy"
                                className={cn("object-cover", photo.position)}
                                sizes="(min-width: 1024px) 30vw, 520px"
                            />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}
