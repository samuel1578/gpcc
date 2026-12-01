import { getSpotlightImages } from "@/lib/data/gallery"
import { GallerySectionClient } from "./gallery-section-client"

export async function GallerySection() {
  const spotlightImages = await getSpotlightImages()
  return <GallerySectionClient images={spotlightImages} />
}
