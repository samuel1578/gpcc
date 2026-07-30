import { createServerClient } from '@supabase/ssr'

/**
 * Sitemap-safe Supabase client.
 * 
 * Does NOT use cookies or next/headers, making it safe for use in 
 * metadata generation like sitemap.xml which can be called in contexts
 * where headers/cookies are not available or cause bailout errors.
 */
export function createSitemapClient() {
    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return []
                },
                setAll(cookiesToSet) {
                    // No-op for sitemap
                },
            },
        }
    )
}
