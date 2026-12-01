import { PageHero } from "@/components/layout/page-hero"
import { ParallaxContent } from "@/components/layout/parallax-content"
import { getPublishedTestimonials } from "@/lib/data/testimonies"
import { TestimoniesList } from "./_components/testimonies-list"
import { BookShowcase } from "./_components/book-showcase"
import { SITE } from "@/lib/site"
import { Metadata } from "next"

export const revalidate = 86400

export const metadata: Metadata = {
    title: "Testimonies",
    description: `Stories of faith, restoration, and divine encounter at ${SITE.name}.`,
    alternates: {
        canonical: "/about/testimonies",
    },
    openGraph: {
        url: "/about/testimonies",
    },
}

export default async function TestimoniesPage() {
    const testimonies = await getPublishedTestimonials()

    return (
        <>
            <PageHero
                pageKey="testimonies"
                eyebrow="Testimonies"
                title="Stories of God's goodness."
                description="We overcome by the blood of the Lamb and by the word of our testimony. Read how God is moving in the lives of our community."
                variant="light"
            />
            <BookShowcase />
            <ParallaxContent>
                <TestimoniesList testimonies={testimonies} />
            </ParallaxContent>
        </>
    )
}
