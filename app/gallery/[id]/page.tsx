import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ImageIcon } from "lucide-react"
import { PhotoGrid } from "@/components/gallery/photo-grid"
import { loadPublicAlbum } from "@/lib/data/gallery"
import { SITE } from "@/lib/site"
import { AlbumShell } from "./_components/album-shell"

export const revalidate = 86400
export const dynamicParams = true

/** Pages are built on their first visit, so a build does not depend on every album. */
export function generateStaticParams() {
    return []
}

interface AlbumPageProps {
    params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: AlbumPageProps): Promise<Metadata> {
    const { id } = await params
    const read = await loadPublicAlbum(id)
    if (read.status !== "found") return { title: "Gallery", robots: { index: false } }

    const { title, cover_url } = read.album
    return {
        title: `${title} | Gallery`,
        description: `Photos from ${title} at ${SITE.name} (${SITE.shortName}).`,
        alternates: { canonical: `/gallery/${id}` },
        openGraph: {
            url: `/gallery/${id}`,
            ...(cover_url ? { images: [cover_url] } : {}),
        },
    }
}

export default async function AlbumPage({ params }: AlbumPageProps) {
    const { id } = await params
    const read = await loadPublicAlbum(id)

    if (read.status === "not_found") notFound()
    // Shows error.tsx. A failed render is not cached, unlike a 404.
    if (read.status === "error") throw new Error("Failed to load album")

    const { title, images } = read.album

    return (
        <AlbumShell>
            <header className="mt-8 mb-10">
                <h1 className="h-section text-ink max-lg:text-white">{title}</h1>
                <p className="label-cap mt-3 text-ink-muted max-lg:text-white/75">
                    {images.length} {images.length === 1 ? "photo" : "photos"}
                </p>
            </header>

            {images.length > 0 ? (
                <PhotoGrid
                    label={title}
                    photos={images.map(({ url, caption }, index) => ({
                        url,
                        caption,
                        alt: caption || `Photo ${index + 1} from ${title}`,
                    }))}
                />
            ) : (
                <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-black/10 p-8 text-center max-lg:bg-white/95">
                    <ImageIcon className="mb-3 h-8 w-8 text-ink-muted/50" aria-hidden />
                    <p className="text-ink-muted">Photos will be added soon.</p>
                </div>
            )}
        </AlbumShell>
    )
}
