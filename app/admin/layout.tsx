import { Metadata } from "next"
import AdminLayoutClient from "./admin-layout-client"

// Admin pages must never be prerendered or served from a shared cache.
export const dynamic = "force-dynamic"

export const metadata: Metadata = {
    robots: {
        index: false,
        follow: false,
        nocache: true,
    },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return <AdminLayoutClient>{children}</AdminLayoutClient>
}
