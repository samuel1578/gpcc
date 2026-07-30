import { PageHero } from "@/components/layout/page-hero"
import { ParallaxContent } from "@/components/layout/parallax-content"
import { MinistriesGridFull } from "./_components/ministries-grid-full"
import { ServiceMinistriesGrid } from "./_components/service-ministries-grid"
import { SITE } from "@/lib/site"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Ministries",
  description: `Explore the ministries of ${SITE.name} — Men, Women, Youth, Children and beyond.`,
  alternates: {
    canonical: "/ministries",
  },
  openGraph: {
    url: "/ministries",
  },
}

export default function MinistriesPage() {
  return (
    <>
      <PageHero
        pageKey="ministries"
        eyebrow="Ministries"
        title="Find your people. Find your purpose."
        description="From men's fellowship to children's church, every ministry exists to help you grow in faith and serve in love."
        variant="light"
      />
      <ParallaxContent>
        <MinistriesGridFull />
        <ServiceMinistriesGrid />
      </ParallaxContent>
    </>
  )
}
