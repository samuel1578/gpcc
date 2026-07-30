import { SITE, SERVICE_TIMES } from "@/lib/site"

/**
 * Homepage Structured Data (JSON-LD)
 * 
 * Implements Church and WebSite schema for the GPCC homepage.
 * This is a Server Component that renders the metadata scripts.
 */
export function HomeStructuredData() {
    const churchId = `${SITE.url}/#church`
    const websiteId = `${SITE.url}/#website`

    const churchData = {
        "@context": "https://schema.org",
        "@type": "Church",
        "@id": churchId,
        name: SITE.name,
        alternateName: SITE.shortName,
        url: SITE.url,
        description: SITE.description,
        logo: `${SITE.url}/images/hero/logo.png`,
        image: `${SITE.url}/images/hero/hero22.webp`,
        email: `mailto:${SITE.contact.email}`,
        telephone: [
            "+233208180188",
            "+233246224766"
        ],
        address: {
            "@type": "PostalAddress",
            streetAddress: "Ablor Adjei, Off The Agbogba-Abokobi Road",
            addressLocality: "Accra",
            addressRegion: "Greater Accra Region",
            addressCountry: "GH",
            postOfficeBoxNumber: "AN 11587",
        },
        geo: {
            "@type": "GeoCoordinates",
            latitude: 5.7171532,
            longitude: -0.2076962,
        },
        hasMap: "https://www.google.com/maps/place/Global+Peace+Christian+Centre/@5.7171532,-0.2076962,17z/",
        sameAs: [
            SITE.social.facebook,
            SITE.social.youtube,
            SITE.social.whatsapp
        ],
        contactPoint: [
            {
                "@type": "ContactPoint",
                telephone: "+233208180188",
                contactType: "general enquiries",
                areaServed: "GH",
                availableLanguage: ["English"],
            },
        ],
        openingHoursSpecification: SERVICE_TIMES.map(service => {
            // Helper to convert "8:30 – 11:30 AM" to ISO format "08:30" and "11:30"
            // Note: This handles cases where only the end time has the AM/PM period.
            const timeRange = service.time.split(" – ")
            if (timeRange.length !== 2) return null

            const parseTime = (t: string, fallbackPeriod?: string) => {
                const parts = t.trim().split(" ")
                let time = parts[0]
                let period = parts[1] || fallbackPeriod

                let [hours, minutes] = time.split(":").map(Number)
                if (isNaN(minutes)) minutes = 0

                if (period === "PM" && hours < 12) hours += 12
                if (period === "AM" && hours === 12) hours = 0

                return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
            }

            try {
                const endParts = timeRange[1].trim().split(" ")
                const fallbackPeriod = endParts[1] // Use AM/PM from the end time if start time lacks it

                return {
                    "@type": "OpeningHoursSpecification",
                    dayOfWeek: service.day,
                    opens: parseTime(timeRange[0], fallbackPeriod),
                    closes: parseTime(timeRange[1]),
                }
            } catch (e) {
                return null
            }
        }).filter(Boolean),
    }

    const websiteData = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": websiteId,
        url: SITE.url,
        name: SITE.name,
        alternateName: SITE.shortName,
        publisher: {
            "@id": churchId,
        },
        inLanguage: "en-GH",
    }

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(churchData).replace(/</g, "\\u003c"),
                }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(websiteData).replace(/</g, "\\u003c"),
                }}
            />
        </>
    )
}
