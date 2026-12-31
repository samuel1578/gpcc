import { getSpotlightImages } from "@/lib/data/gallery"
import { GallerySectionClient } from "./gallery-section-client"

export async function GallerySection() {
  const photos = await getSpotlightImages()
  return <GallerySectionClient photos={photos} />
}
