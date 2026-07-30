import type { Metadata } from "next"
import { ProfilePresidentClient } from "./_components/profile-president-client"
import { SITE } from "@/lib/site"

export const metadata: Metadata = {
    title: `Apostle Henry Ampomah-Boateng | ${SITE.shortName}`,
    description:
        `Profile of Apostle Henry Ampomah-Boateng, Founder & Chairman of ${SITE.name} (${SITE.shortName}).`,
    alternates: {
        canonical: "/about/profile-president",
    },
    openGraph: {
        url: "/about/profile-president",
    },
}

export default function ProfilePresidentPage() {
    return <ProfilePresidentClient />
}
