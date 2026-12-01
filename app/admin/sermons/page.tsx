import { requireAdminPage } from "@/lib/auth/admin"
import { SermonsAdminClient } from "./sermons-client"

export default async function SermonsAdminPage() {
    await requireAdminPage("/admin/sermons")

    return <SermonsAdminClient />
}
