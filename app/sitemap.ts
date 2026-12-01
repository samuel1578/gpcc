import { MetadataRoute } from "next"
import { SITE } from "@/lib/site"
import { getPublishedEvents } from "@/lib/data/events"

export const revalidate = 86400 // Daily, or on demand when events change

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
    // Errors propagate so ISR keeps the last good sitemap.
    const events = await getPublishedEvents()
    const eventRoutes: MetadataRoute.Sitemap = events
        .filter((event) => typeof event.slug === "string" && event.slug.trim() !== "")
        .map((event) => {
            const lastModified = new Date(event.updated_at || event.created_at)

            return {
                url: `${baseUrl}/events/${event.slug}`,
                ...(isNaN(lastModified.getTime()) ? {} : { lastModified }),
                changeFrequency: "weekly",
                priority: 0.6,
            }
        })

    return [...staticRoutes, ...eventRoutes]
}
