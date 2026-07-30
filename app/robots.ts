import { MetadataRoute } from "next"
import { SITE } from "@/lib/site"

/**
 * GPCC Robots configuration
 * 
 * Allows crawling of the public website while referencing the sitemap.
 * We do not explicitly disallow /admin here to allow crawlers to see 
 * the 'noindex' metadata on those pages.
 */
export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
        },
        sitemap: `${SITE.url}/sitemap.xml`,
    }
}
