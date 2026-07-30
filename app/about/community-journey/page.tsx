import type { Metadata } from "next"
import { CommunityJourneyClient } from "./_components/community-journey-client"
import { SITE } from "@/lib/site"

export const metadata: Metadata = {
    title: "Our Journey",
    description: `Explore the timeline of ${SITE.name}'s journey through the community.`,
}

export default function CommunityJourneyPage() {
    return <CommunityJourneyClient />
}
