import { MetadataRoute } from "next"
import { SITE } from "@/lib/site"
import { getPublishedEvents } from "@/lib/actions/events"

export const revalidate = 3600 // Revalidate at most every hour

/**
 * GPCC Sitemap Generator
 * 
 * Includes all public static routes and dynamic published event pages.
 * Uses SITE.url as the production origin.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = SITE.url

    // 1. Static Public Routes
    // We omit lastModified for static routes as there is no reliable source 
    // in the project that tracks their individual file modification times accurately 
    // without using new Date() which would be misleading.
    const staticRoutes: MetadataRoute.Sitemap = [
        {
            url: `${baseUrl}`,
            changeFrequency: "weekly",
            priority: 1.0,
        },
        {
            url: `${baseUrl}/about`,
            changeFrequency: "monthly",
            priority: 0.7,
        },
        {
            url: `${baseUrl}/about/who-we-are`,
            changeFrequency: "monthly",
            priority: 0.7,
        },
        {
            url: `${baseUrl}/about/leadership`,
            changeFrequency: "monthly",
            priority: 0.7,
        },
        {
            url: `${baseUrl}/about/community-journey`,
            changeFrequency: "monthly",
            priority: 0.7,
        },
        {
            url: `${baseUrl}/about/testimonies`,
            changeFrequency: "monthly",
            priority: 0.7,
        },
        {
            url: `${baseUrl}/about/beliefs`,
            changeFrequency: "monthly",
            priority: 0.7,
        },
        {
            url: `${baseUrl}/about/history`,
            changeFrequency: "monthly",
            priority: 0.7,
        },
        {
            url: `${baseUrl}/about/profile-president`,
            changeFrequency: "monthly",
            priority: 0.7,
        },
        {
            url: `${baseUrl}/ministries`,
            changeFrequency: "weekly",
            priority: 0.8,
        },
        {
            url: `${baseUrl}/events`,
            changeFrequency: "weekly",
            priority: 0.8,
        },
        {
            url: `${baseUrl}/media-center`,
            changeFrequency: "weekly",
            priority: 0.8,
        },
        {
            url: `${baseUrl}/media-center/sermons`,
            changeFrequency: "weekly",
            priority: 0.8,
        },
        {
            url: `${baseUrl}/gallery`,
            changeFrequency: "weekly",
            priority: 0.8,
        },
        {
            url: `${baseUrl}/contact`,
            changeFrequency: "monthly",
            priority: 0.7,
        },
    ]

    // 2. Dynamic Event Routes
    let eventRoutes: MetadataRoute.Sitemap = []
    try {
        // Use sitemap-safe client to avoid cookie/header issues
        const events = await getPublishedEvents(true)

        if (Array.isArray(events)) {
            eventRoutes = events
                .filter(event => {
                    // Defensive validation: Published status, non-empty slug
                    return event &&
                        event.status === "published" &&
                        typeof event.slug === "string" &&
                        event.slug.trim() !== ""
                })
                .map((event) => {
                    // Safe date parsing
                    let lastModified: Date | undefined = undefined
                    const dateStr = event.updated_at || event.created_at

                    if (dateStr) {
                        const parsedDate = new Date(dateStr)
                        if (!isNaN(parsedDate.getTime())) {
                            lastModified = parsedDate
                        }
                    }

                    return {
                        url: `${baseUrl}/events/${event.slug}`,
                        ...(lastModified ? { lastModified } : {}),
                        changeFrequency: "weekly",
                        priority: 0.6,
                    }
                })
        }
    } catch (error) {
        // Fail gracefully: log the error and return static routes only
        console.error("Sitemap Generation Error (Events):", error)
    }

    return [...staticRoutes, ...eventRoutes]
}
