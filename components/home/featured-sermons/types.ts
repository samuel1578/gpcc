import type { Leader } from "@/lib/leadership"

export type SermonSpeaker = {
  name: string
  role: string | null
  portrait: Pick<Leader, "image" | "face"> | null
}

/** What the section needs to draw one sermon, worked out on the server. */
export type FeaturedSermon = {
  id: string
  title: string
  youtubeUrl: string
  /** Null when the link has no valid ID: the sermon then opens on YouTube instead of playing here. */
  videoId: string | null
  speaker: SermonSpeaker | null
  scripture: string | null
  date: string | null
}

export type Layout = "room" | "stack"
