import { HeroSection } from "@/components/home/hero-section"
import { ThemeSection } from "@/components/home/theme-section"
import { FeaturedSermons } from "@/components/home/featured-sermons"
import { PastorWelcome } from "@/components/home/pastor-welcome"
import { MinistriesGrid } from "@/components/home/ministries-grid"
import { ServiceTimes } from "@/components/home/service-times"
import { MediaEvents } from "@/components/home/media-events"
import { TestimoniesSection } from "@/components/home/testimonies-section"
import { GallerySection } from "@/components/home/gallery-section"
import { GivingSection } from "@/components/home/giving-section"
import { ConnectSection } from "@/components/home/connect-section"
import { ParallaxContent } from "@/components/layout/parallax-content"
import { getFeaturedTestimonials } from "@/lib/data/testimonies"
import { getHomepageFeaturedEvents } from "@/lib/data/events"
import { getSpotlightSermons } from "@/lib/data/sermons"
import { Metadata } from "next"
import { HomeStructuredData } from "@/components/seo/home-structured-data"

export const revalidate = 86400

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
  openGraph: {
    url: "/",
  },
}

export default async function HomePage() {
  const [featuredTestimonials, homepageEvents, spotlightSermons] = await Promise.all([
    getFeaturedTestimonials(),
    getHomepageFeaturedEvents(),
    getSpotlightSermons(),
  ])

  return (
    <>
      <HomeStructuredData />
      <HeroSection />
      <ParallaxContent>
        <ThemeSection />
        <FeaturedSermons sermons={spotlightSermons} />
        <PastorWelcome />
        <MinistriesGrid />
        <ServiceTimes />
        <MediaEvents events={homepageEvents} />
        <TestimoniesSection testimonies={featuredTestimonials} />
        <GallerySection />
        <GivingSection />
        <ConnectSection />
      </ParallaxContent>
    </>
  )
}
