import { createServerClient } from '@supabase/ssr'

/**
 * Cookie-free Supabase client (anon key) for public reads.
 *
 * It never touches cookies or next/headers, so pages that use it can be
 * prerendered and cached. Never use it for admin reads or mutations.
 */
export function createPublicClient() {
    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return []
                },
                setAll() {
                    // No session to persist
                },
            },
        }
    )
}
