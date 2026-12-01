import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
    return await updateSession(request)
}

export const config = {
    // Admin only. No file-extension exclusions: they would bypass the guard.
    matcher: ['/admin', '/admin/:path*'],
}
