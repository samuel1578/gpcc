import { findLeader } from "@/lib/leadership"
import { extractYouTubeId } from "@/lib/youtube"
import type { Sermon } from "@/lib/types/database"
import { FeaturedSermonsSection } from "./featured-sermons/featured-sermons-section"
import type { FeaturedSermon, SermonSpeaker } from "./featured-sermons/types"

/** A leader from the leadership list, or a guest. An unknown slug means no byline. */
function resolveSpeaker(sermon: Sermon): SermonSpeaker | null {
  if (sermon.speaker_slug) {
    const leader = findLeader(sermon.speaker_slug)
    return leader
      ? { name: leader.name, role: leader.role, portrait: { image: leader.image, face: leader.face } }
      : null
  }

  const name = sermon.speaker_name?.trim()
  return name ? { name, role: sermon.speaker_role?.trim() || null, portrait: null } : null
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

function formatDate(value: string | null | undefined): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date)
}

function toFeaturedSermon(sermon: Sermon): FeaturedSermon {
  return {
    id: sermon.id,
    title: sermon.title,
    youtubeUrl: sermon.youtube_url,
    videoId: extractYouTubeId(`youtu.be/${sermon.youtube_id ?? ""}`) ?? extractYouTubeId(sermon.youtube_url),
    speaker: resolveSpeaker(sermon),
    scripture: sermon.scripture?.trim() || null,
    date: formatDate(sermon.sermon_date),
  }
}

/** Homepage section for the admin-selected spotlight sermons (0 to 6). Hidden when there are none. */
export function FeaturedSermons({ sermons }: { sermons: Sermon[] }) {
  if (sermons.length === 0) return null
  return <FeaturedSermonsSection sermons={sermons.map(toFeaturedSermon)} />
}
